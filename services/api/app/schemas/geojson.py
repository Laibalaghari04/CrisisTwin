from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Position = tuple[float, float]
LineStringCoordinates = list[Position]
MultiLineStringCoordinates = list[LineStringCoordinates]
LinearRing = list[Position]
PolygonCoordinates = list[LinearRing]
MultiPolygonCoordinates = list[PolygonCoordinates]
StringOrStrings = str | list[str]
Identifier = int | str


class GeoJsonModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class LineStringGeometry(GeoJsonModel):
    type: Literal["LineString"]
    coordinates: LineStringCoordinates


class MultiLineStringGeometry(GeoJsonModel):
    type: Literal["MultiLineString"]
    coordinates: MultiLineStringCoordinates


class PolygonGeometry(GeoJsonModel):
    type: Literal["Polygon"]
    coordinates: PolygonCoordinates


class MultiPolygonGeometry(GeoJsonModel):
    type: Literal["MultiPolygon"]
    coordinates: MultiPolygonCoordinates


class BoundaryProperties(GeoJsonModel):
    name: str
    source: Literal["OpenStreetMap"]
    place_query: str
    retrieved_at: str


class BoundaryFeature(GeoJsonModel):
    type: Literal["Feature"]
    id: str
    geometry: PolygonGeometry | MultiPolygonGeometry
    properties: BoundaryProperties


class BoundaryFeatureCollection(GeoJsonModel):
    type: Literal["FeatureCollection"]
    features: list[BoundaryFeature] = Field(min_length=1)


class RoadProperties(GeoJsonModel):
    edge_id: str
    u: Identifier
    v: Identifier
    key: Identifier
    osmid: Identifier | list[Identifier] | None = None
    highway: StringOrStrings
    length_m: float = Field(ge=0)
    oneway: bool
    name: StringOrStrings | None = None
    ref: StringOrStrings | None = None
    lanes: StringOrStrings | None = None
    maxspeed: StringOrStrings | None = None


class RoadFeature(GeoJsonModel):
    type: Literal["Feature"]
    id: str
    geometry: LineStringGeometry | MultiLineStringGeometry
    properties: RoadProperties


class RoadFeatureCollection(GeoJsonModel):
    type: Literal["FeatureCollection"]
    features: list[RoadFeature]


class HealthResponse(GeoJsonModel):
    status: Literal["ok"]
    service: Literal["crisistwin-api"]
