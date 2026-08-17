import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getKarachiBoundary, getKarachiRoads } from "./geospatialApi";
import type {
  BoundaryFeatureCollection,
  RoadFeatureCollection,
} from "./geospatialTypes";
import { useKarachiGeospatialData } from "./useKarachiGeospatialData";

vi.mock("./geospatialApi", () => ({
  getKarachiBoundary: vi.fn(),
  getKarachiRoads: vi.fn(),
}));

const BOUNDARY: BoundaryFeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "karachi-boundary",
      geometry: {
        type: "Polygon",
        coordinates: [[[67, 24.8], [67.1, 24.8], [67, 24.8]]],
      },
      properties: {
        name: "Karachi",
        source: "OpenStreetMap",
        place_query: "Karachi, Pakistan",
        retrieved_at: "2026-08-13T00:00:00+00:00",
      },
    },
  ],
};

const ROADS: RoadFeatureCollection = { type: "FeatureCollection", features: [] };

beforeEach(() => {
  vi.mocked(getKarachiBoundary).mockReset();
  vi.mocked(getKarachiRoads).mockReset();
});

describe("useKarachiGeospatialData", () => {
  it("moves from loading to ready with validated geographic data", async () => {
    vi.mocked(getKarachiBoundary).mockResolvedValue(BOUNDARY);
    vi.mocked(getKarachiRoads).mockResolvedValue(ROADS);

    const { result } = renderHook(() => useKarachiGeospatialData());

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.boundary).toBe(BOUNDARY);
    expect(result.current.roads).toBe(ROADS);
  });

  it("keeps a contained error state when geographic requests fail", async () => {
    vi.mocked(getKarachiBoundary).mockRejectedValue(new Error("offline"));
    vi.mocked(getKarachiRoads).mockResolvedValue(ROADS);

    const { result } = renderHook(() => useKarachiGeospatialData());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.message).toBe("Spatial API unavailable. Basemap remains active.");
    expect(result.current.roads).toBeNull();
  });
});
