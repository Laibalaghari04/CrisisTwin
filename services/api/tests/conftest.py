import json
from pathlib import Path

import pytest
from fastapi import FastAPI

from app.core.config import Settings
from app.main import create_app

BOUNDARY_FIXTURE = {
    "type": "FeatureCollection",
    "features": [
        {
            "type": "Feature",
            "id": "karachi-boundary",
            "geometry": {
                "type": "Polygon",
                "coordinates": [
                    [
                        [66.9, 24.8],
                        [67.2, 24.8],
                        [67.2, 25.0],
                        [66.9, 25.0],
                        [66.9, 24.8],
                    ]
                ],
            },
            "properties": {
                "name": "Karachi",
                "source": "OpenStreetMap",
                "place_query": "Karachi, Pakistan",
                "retrieved_at": "2026-08-13T00:00:00+00:00",
            },
        }
    ],
}

ROADS_FIXTURE = {
    "type": "FeatureCollection",
    "features": [
        {
            "type": "Feature",
            "id": "123:456:0",
            "geometry": {
                "type": "LineString",
                "coordinates": [[67.0, 24.85], [67.02, 24.87]],
            },
            "properties": {
                "edge_id": "123:456:0",
                "u": 123,
                "v": 456,
                "key": 0,
                "osmid": 789,
                "highway": "primary",
                "length_m": 2410.0,
                "oneway": True,
                "name": "Fixture Road",
            },
        }
    ],
}


def write_geojson(data_root: Path, filename: str, payload: dict[str, object]) -> None:
    data_root.mkdir(parents=True, exist_ok=True)
    (data_root / filename).write_text(json.dumps(payload), encoding="utf-8")


@pytest.fixture
def prepared_data_root(tmp_path: Path) -> Path:
    write_geojson(tmp_path, "karachi_boundary.geojson", BOUNDARY_FIXTURE)
    write_geojson(tmp_path, "karachi_roads_display.geojson", ROADS_FIXTURE)
    return tmp_path


@pytest.fixture
def api_app(prepared_data_root: Path) -> FastAPI:
    settings = Settings(
        data_root=prepared_data_root,
        cors_origins="http://localhost:3000",
    )
    return create_app(settings)
