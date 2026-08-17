import { afterEach, describe, expect, it, vi } from "vitest";
import { GeospatialDataError, getKarachiRoads } from "./geospatialApi";

const ROAD_COLLECTION = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "1:2:0",
      geometry: { type: "LineString", coordinates: [[67, 24.8], [67.1, 24.9]] },
      properties: {
        edge_id: "1:2:0",
        u: 1,
        v: 2,
        key: 0,
        highway: "primary",
        length_m: 120,
        oneway: false,
      },
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Karachi geospatial API client", () => {
  it("accepts a valid road FeatureCollection", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(ROAD_COLLECTION), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const roads = await getKarachiRoads();

    expect(roads.features).toHaveLength(1);
    expect(roads.features[0].properties.edge_id).toBe("1:2:0");
  });

  it("reports a contained error when the spatial service is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("connection refused")));

    await expect(getKarachiRoads()).rejects.toEqual(
      new GeospatialDataError("The CrisisTwin spatial service is unavailable."),
    );
  });

  it("rejects invalid GeoJSON before it reaches deck.gl", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ type: "FeatureCollection", features: [{}] }), {
          status: 200,
        }),
      ),
    );

    await expect(getKarachiRoads()).rejects.toEqual(
      new GeospatialDataError("The spatial service returned invalid GeoJSON."),
    );
  });
});
