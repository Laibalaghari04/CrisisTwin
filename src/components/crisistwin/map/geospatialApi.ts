import type {
  BoundaryFeatureCollection,
  RoadFeatureCollection,
} from "./geospatialTypes";

const API_ROOT =
  process.env.NEXT_PUBLIC_CRISISTWIN_API_URL?.replace(/\/$/, "") ??
  "http://127.0.0.1:8000";

export class GeospatialDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeospatialDataError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCoordinates(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

function isFeatureCollection(
  value: unknown,
  geometryTypes: ReadonlySet<string>,
): value is { type: "FeatureCollection"; features: unknown[] } {
  if (!isRecord(value) || value.type !== "FeatureCollection" || !Array.isArray(value.features)) {
    return false;
  }

  return value.features.every((feature) => {
    if (!isRecord(feature) || feature.type !== "Feature" || typeof feature.id !== "string") {
      return false;
    }
    if (!isRecord(feature.geometry) || !geometryTypes.has(String(feature.geometry.type))) {
      return false;
    }
    return isCoordinates(feature.geometry.coordinates) && isRecord(feature.properties);
  });
}

async function requestGeoJson<T>(
  path: string,
  geometryTypes: ReadonlySet<string>,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      headers: { Accept: "application/geo+json, application/json" },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new GeospatialDataError("The CrisisTwin spatial service is unavailable.");
  }

  if (!response.ok) {
    throw new GeospatialDataError(
      response.status === 503
        ? "Prepared Karachi geography is unavailable."
        : "Karachi geography could not be loaded.",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeospatialDataError("The spatial service returned invalid JSON.");
  }

  if (!isFeatureCollection(payload, geometryTypes)) {
    throw new GeospatialDataError("The spatial service returned invalid GeoJSON.");
  }
  return payload as T;
}

export function getKarachiBoundary(signal?: AbortSignal) {
  return requestGeoJson<BoundaryFeatureCollection>(
    "/api/v1/geospatial/karachi/boundary",
    new Set(["Polygon", "MultiPolygon"]),
    signal,
  );
}

export function getKarachiRoads(signal?: AbortSignal) {
  return requestGeoJson<RoadFeatureCollection>(
    "/api/v1/geospatial/karachi/roads",
    new Set(["LineString", "MultiLineString"]),
    signal,
  );
}
