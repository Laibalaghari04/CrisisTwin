"use client";

import { useEffect, useState } from "react";
import { getKarachiBoundary, getKarachiRoads } from "./geospatialApi";
import type { KarachiGeospatialState } from "./geospatialTypes";

const INITIAL_STATE: KarachiGeospatialState = {
  status: "loading",
  boundary: null,
  roads: null,
  message: null,
};

export function useKarachiGeospatialData() {
  const [state, setState] = useState<KarachiGeospatialState>(INITIAL_STATE);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getKarachiBoundary(controller.signal),
      getKarachiRoads(controller.signal),
    ])
      .then(([boundary, roads]) => {
        setState({ status: "ready", boundary, roads, message: null });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({
          status: "error",
          boundary: null,
          roads: null,
          message: "Spatial API unavailable. Basemap remains active.",
        });
      });

    return () => controller.abort();
  }, []);

  return state;
}
