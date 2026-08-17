"""Build cached Karachi boundary, routing graph, and display road GeoJSON."""

import argparse
import json
import logging
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import geopandas as gpd
import osmnx as ox
import pandas as pd
from shapely import make_valid
from shapely.geometry import GeometryCollection, MultiPolygon, Polygon, mapping
from shapely.ops import unary_union

from app.core.config import REPOSITORY_ROOT
from app.schemas.geojson import BoundaryFeatureCollection, RoadFeatureCollection

LOGGER = logging.getLogger("crisistwin.spatial.build")
PLACE_QUERY = "Karachi, Pakistan"
NETWORK_TYPE = "drive"
DISPLAY_SIMPLIFICATION_METERS = 4.0
DISPLAY_HIGHWAY_CLASSES = {
    "motorway",
    "motorway_link",
    "trunk",
    "trunk_link",
    "primary",
    "primary_link",
    "secondary",
    "secondary_link",
}

RAW_ROOT = REPOSITORY_ROOT / "data" / "geospatial" / "raw"
PROCESSED_ROOT = REPOSITORY_ROOT / "data" / "geospatial" / "processed"
RAW_BOUNDARY_PATH = RAW_ROOT / "karachi_boundary_source.geojson"
RAW_GRAPH_PATH = RAW_ROOT / "karachi_drive.graphml"
BOUNDARY_PATH = PROCESSED_ROOT / "karachi_boundary.geojson"
ROADS_PATH = PROCESSED_ROOT / "karachi_roads_display.geojson"
METADATA_PATH = PROCESSED_ROOT / "karachi_metadata.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Retrieve and prepare cached OpenStreetMap geography for Karachi.",
    )
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Ignore existing raw boundary/GraphML artifacts and query OSM again.",
    )
    return parser.parse_args()


def configure_osmnx() -> None:
    ox.settings.use_cache = True
    ox.settings.cache_folder = RAW_ROOT / "osmnx_cache"
    ox.settings.requests_timeout = 600
    # The public status endpoint can emit malformed future slot timestamps.
    # Requests remain sequential and cached; only the faulty status-derived sleep is disabled.
    ox.settings.overpass_rate_limit = False
    ox.settings.log_console = True


def atomic_json_write(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = path.with_suffix(f"{path.suffix}.tmp")
    temporary_path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    temporary_path.replace(path)


def normalized_boundary(geometry: Any) -> Polygon | MultiPolygon:
    valid_geometry = make_valid(geometry)
    if isinstance(valid_geometry, (Polygon, MultiPolygon)):
        return valid_geometry
    if isinstance(valid_geometry, GeometryCollection):
        polygons = [
            part
            for part in valid_geometry.geoms
            if isinstance(part, (Polygon, MultiPolygon))
        ]
        merged = unary_union(polygons)
        if isinstance(merged, (Polygon, MultiPolygon)):
            return merged
    raise ValueError("The geocoded Karachi result did not contain a polygonal boundary.")


def load_or_fetch_boundary(refresh: bool) -> tuple[gpd.GeoDataFrame, Polygon | MultiPolygon]:
    if RAW_BOUNDARY_PATH.is_file() and not refresh:
        LOGGER.info("Using cached raw boundary: %s", RAW_BOUNDARY_PATH)
        boundary_gdf = gpd.read_file(RAW_BOUNDARY_PATH)
    else:
        LOGGER.info("Geocoding boundary with OSMnx query=%r", PLACE_QUERY)
        boundary_gdf = ox.geocode_to_gdf(PLACE_QUERY).to_crs(4326)
        raw_payload = json.loads(boundary_gdf.to_json(drop_id=True))
        atomic_json_write(RAW_BOUNDARY_PATH, raw_payload)

    if boundary_gdf.empty:
        raise ValueError("OSMnx returned no Karachi boundary.")
    return boundary_gdf, normalized_boundary(boundary_gdf.geometry.iloc[0])


def load_or_fetch_graph(boundary: Polygon | MultiPolygon, refresh: bool) -> Any:
    if RAW_GRAPH_PATH.is_file() and not refresh:
        LOGGER.info("Using cached routing graph: %s", RAW_GRAPH_PATH)
        return ox.load_graphml(RAW_GRAPH_PATH)

    LOGGER.info("Downloading OSM %s network inside the Karachi boundary", NETWORK_TYPE)
    graph = ox.graph_from_polygon(
        boundary,
        network_type=NETWORK_TYPE,
        simplify=True,
        retain_all=False,
    )
    ox.save_graphml(graph, filepath=RAW_GRAPH_PATH)
    return graph


def value_as_json(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (list, tuple, set)):
        return [value_as_json(item) for item in value]
    if hasattr(value, "item"):
        return value.item()
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    return value


def highway_classes(value: Any) -> list[str]:
    normalized = value_as_json(value)
    if isinstance(normalized, list):
        return [str(item) for item in normalized]
    if normalized is None:
        return []
    return [str(normalized)]


def display_edge_key(row: Any) -> str:
    endpoints = sorted((str(row.u), str(row.v)))
    osmid = json.dumps(value_as_json(getattr(row, "osmid", None)), sort_keys=True)
    return f"{endpoints[0]}:{endpoints[1]}:{osmid}"


def build_boundary_feature(
    boundary: Polygon | MultiPolygon,
    retrieved_at: str,
) -> dict[str, Any]:
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "id": "karachi-boundary",
                "geometry": mapping(boundary),
                "properties": {
                    "name": "Karachi",
                    "source": "OpenStreetMap",
                    "place_query": PLACE_QUERY,
                    "retrieved_at": retrieved_at,
                },
            }
        ],
    }


def build_display_roads(graph: Any) -> tuple[dict[str, Any], Counter[str]]:
    edges = ox.graph_to_gdfs(graph, nodes=False, edges=True, fill_edge_geometry=True).reset_index()
    display_mask = edges["highway"].map(
        lambda value: bool(set(highway_classes(value)) & DISPLAY_HIGHWAY_CLASSES)
    )
    display_edges = edges.loc[display_mask].copy()
    display_edges["_display_key"] = display_edges.apply(display_edge_key, axis=1)
    display_edges = display_edges.drop_duplicates(subset="_display_key", keep="first")

    projected = ox.projection.project_gdf(display_edges)
    projected.geometry = projected.geometry.simplify(
        DISPLAY_SIMPLIFICATION_METERS,
        preserve_topology=True,
    )
    display_edges = projected.to_crs(4326)

    features: list[dict[str, Any]] = []
    class_counts: Counter[str] = Counter()
    for row in display_edges.itertuples(index=False):
        classes = highway_classes(row.highway)
        class_counts.update(classes)
        edge_id = f"{row.u}:{row.v}:{row.key}"
        properties = {
            "edge_id": edge_id,
            "u": value_as_json(row.u),
            "v": value_as_json(row.v),
            "key": value_as_json(row.key),
            "osmid": value_as_json(getattr(row, "osmid", None)),
            "highway": value_as_json(row.highway),
            "length_m": float(row.length),
            "oneway": bool(row.oneway),
            "name": value_as_json(getattr(row, "name", None)),
            "ref": value_as_json(getattr(row, "ref", None)),
            "lanes": value_as_json(getattr(row, "lanes", None)),
            "maxspeed": value_as_json(getattr(row, "maxspeed", None)),
        }
        properties = {key: value for key, value in properties.items() if value is not None}
        features.append(
            {
                "type": "Feature",
                "id": edge_id,
                "geometry": mapping(row.geometry),
                "properties": properties,
            }
        )

    return {"type": "FeatureCollection", "features": features}, class_counts


def build(refresh: bool = False) -> dict[str, Any]:
    RAW_ROOT.mkdir(parents=True, exist_ok=True)
    PROCESSED_ROOT.mkdir(parents=True, exist_ok=True)
    configure_osmnx()

    boundary_gdf, boundary = load_or_fetch_boundary(refresh)
    graph = load_or_fetch_graph(boundary, refresh)
    retrieved_at = datetime.now(UTC).isoformat()

    boundary_payload = build_boundary_feature(boundary, retrieved_at)
    roads_payload, highway_counts = build_display_roads(graph)

    validated_boundary = BoundaryFeatureCollection.model_validate(boundary_payload)
    validated_roads = RoadFeatureCollection.model_validate(roads_payload)
    atomic_json_write(BOUNDARY_PATH, validated_boundary.model_dump(exclude_none=True))
    atomic_json_write(ROADS_PATH, validated_roads.model_dump(exclude_none=True))

    metadata = {
        "source": "OpenStreetMap",
        "retrieval_library": f"OSMnx {ox.__version__}",
        "place_query": PLACE_QUERY,
        "boundary_display_name": value_as_json(boundary_gdf.iloc[0].get("display_name")),
        "boundary_osm_type": value_as_json(boundary_gdf.iloc[0].get("osm_type")),
        "boundary_osm_id": value_as_json(boundary_gdf.iloc[0].get("osm_id")),
        "retrieved_at": retrieved_at,
        "network_type": NETWORK_TYPE,
        "graph_nodes": len(graph.nodes),
        "graph_edges": len(graph.edges),
        "processed_road_features": len(validated_roads.features),
        "display_highway_classes": sorted(DISPLAY_HIGHWAY_CLASSES),
        "display_strategy": (
            "motorway/trunk/primary/secondary classes with reverse-direction "
            "rendering duplicates collapsed; full directed graph retained in GraphML"
        ),
        "display_class_counts": dict(sorted(highway_counts.items())),
        "display_simplification_meters": DISPLAY_SIMPLIFICATION_METERS,
        "files": {
            "raw_boundary": {
                "path": str(RAW_BOUNDARY_PATH.relative_to(REPOSITORY_ROOT)),
                "bytes": RAW_BOUNDARY_PATH.stat().st_size,
            },
            "raw_graph": {
                "path": str(RAW_GRAPH_PATH.relative_to(REPOSITORY_ROOT)),
                "bytes": RAW_GRAPH_PATH.stat().st_size,
            },
            "processed_boundary": {
                "path": str(BOUNDARY_PATH.relative_to(REPOSITORY_ROOT)),
                "bytes": BOUNDARY_PATH.stat().st_size,
            },
            "processed_roads": {
                "path": str(ROADS_PATH.relative_to(REPOSITORY_ROOT)),
                "bytes": ROADS_PATH.stat().st_size,
            },
        },
    }
    atomic_json_write(METADATA_PATH, metadata)
    return metadata


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    metadata = build(refresh=parse_args().refresh)
    LOGGER.info(
        "Karachi data ready nodes=%s edges=%s display_features=%s boundary_bytes=%s roads_bytes=%s",
        metadata["graph_nodes"],
        metadata["graph_edges"],
        metadata["processed_road_features"],
        metadata["files"]["processed_boundary"]["bytes"],
        metadata["files"]["processed_roads"]["bytes"],
    )


if __name__ == "__main__":
    main()
