export type Position = [longitude: number, latitude: number];

export interface LineStringGeometry {
  type: "LineString";
  coordinates: Position[];
}

export interface MultiLineStringGeometry {
  type: "MultiLineString";
  coordinates: Position[][];
}

export interface PolygonGeometry {
  type: "Polygon";
  coordinates: Position[][];
}

export interface MultiPolygonGeometry {
  type: "MultiPolygon";
  coordinates: Position[][][];
}

export interface GeoJsonFeature<G, P> {
  type: "Feature";
  id: string;
  geometry: G;
  properties: P;
}

export interface GeoJsonFeatureCollection<F> {
  type: "FeatureCollection";
  features: F[];
}

export interface BoundaryProperties {
  name: string;
  source: "OpenStreetMap";
  place_query: string;
  retrieved_at: string;
}

export interface RoadProperties {
  edge_id: string;
  u: number | string;
  v: number | string;
  key: number | string;
  osmid?: number | string | Array<number | string>;
  highway: string | string[];
  length_m: number;
  oneway: boolean;
  name?: string | string[];
  ref?: string | string[];
  lanes?: string | string[];
  maxspeed?: string | string[];
}

export type BoundaryFeature = GeoJsonFeature<
  PolygonGeometry | MultiPolygonGeometry,
  BoundaryProperties
>;
export type RoadFeature = GeoJsonFeature<
  LineStringGeometry | MultiLineStringGeometry,
  RoadProperties
>;
export type BoundaryFeatureCollection = GeoJsonFeatureCollection<BoundaryFeature>;
export type RoadFeatureCollection = GeoJsonFeatureCollection<RoadFeature>;

export type GeospatialDataStatus = "loading" | "ready" | "error";

export interface KarachiGeospatialState {
  status: GeospatialDataStatus;
  boundary: BoundaryFeatureCollection | null;
  roads: RoadFeatureCollection | null;
  message: string | null;
}
