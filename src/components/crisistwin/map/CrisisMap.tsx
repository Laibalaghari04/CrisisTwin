"use client";

import { MapboxOverlay } from "@deck.gl/mapbox";
import { GeoJsonLayer } from "@deck.gl/layers";
import * as maplibregl from "maplibre-gl";
import type { IControl, Map as MapLibreMap } from "maplibre-gl";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MapContextState } from "@/components/crisistwin/types";
import { CoordinateReadout } from "./CoordinateReadout";
import { GeospatialDataStatus } from "./GeospatialDataStatus";
import type {
  BoundaryFeatureCollection,
  BoundaryProperties,
  GeospatialDataStatus as GeoDataStatus,
  RoadFeatureCollection,
  RoadProperties,
} from "./geospatialTypes";
import { KARACHI_MAP_STYLE } from "./mapStyle";

interface CrisisMapProps {
  baseVisible: boolean;
  roadsVisible: boolean;
  boundary: BoundaryFeatureCollection | null;
  roads: RoadFeatureCollection | null;
  geospatialStatus: GeoDataStatus;
}

const INITIAL_CONTEXT: MapContextState = {
  longitude: 67.0251,
  latitude: 24.8796,
  zoom: 10.8,
  bearing: -8,
};

const MAPLIBRE_WORKER_URL = "/vendor/maplibre-gl/maplibre-gl-worker.mjs";

type RoadTier = "motorway" | "trunk" | "primary" | "secondary" | "link";

function roadTier(highway: string | string[]): RoadTier {
  const classes = Array.isArray(highway) ? highway : [highway];
  const throughClasses = classes.filter((roadClass) => !roadClass.endsWith("_link"));

  if (throughClasses.some((roadClass) => roadClass === "motorway")) return "motorway";
  if (throughClasses.some((roadClass) => roadClass === "trunk")) return "trunk";
  if (throughClasses.some((roadClass) => roadClass === "primary")) return "primary";
  if (throughClasses.some((roadClass) => roadClass === "secondary")) return "secondary";
  return "link";
}

function roadColor(properties: RoadProperties): [number, number, number, number] {
  switch (roadTier(properties.highway)) {
    case "motorway":
      return [198, 226, 217, 190];
    case "trunk":
      return [177, 214, 203, 175];
    case "primary":
      return [145, 193, 180, 155];
    case "secondary":
      return [102, 148, 136, 105];
    case "link":
      return [106, 150, 138, 85];
  }
}

function roadWidth(properties: RoadProperties) {
  switch (roadTier(properties.highway)) {
    case "motorway":
      return 2;
    case "trunk":
      return 1.7;
    case "primary":
      return 1.25;
    case "secondary":
      return 0.7;
    case "link":
      return 0.5;
  }
}

export function CrisisMap({
  baseVisible,
  roadsVisible,
  boundary,
  roads,
  geospatialStatus,
}: CrisisMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const frameRef = useRef<number | null>(null);
  const [context, setContext] = useState(INITIAL_CONTEXT);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let map: MapLibreMap | null = null;
    let overlay: MapboxOverlay | null = null;
    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    let initializationErrorTimer: ReturnType<typeof setTimeout> | null = null;

    try {
      maplibregl.setWorkerUrl(MAPLIBRE_WORKER_URL);
      const mapInstance = new maplibregl.Map({
        container: containerRef.current,
        style: KARACHI_MAP_STYLE,
        center: [INITIAL_CONTEXT.longitude, INITIAL_CONTEXT.latitude],
        zoom: INITIAL_CONTEXT.zoom,
        bearing: INITIAL_CONTEXT.bearing,
        pitch: 30,
        minZoom: 8.5,
        maxZoom: 18,
        maxPitch: 68,
        attributionControl: false,
      });
      map = mapInstance;
      mapRef.current = mapInstance;

      mapInstance.addControl(new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }), "top-right");
      mapInstance.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

      overlay = new MapboxOverlay({
        interleaved: false,
        layers: [],
      });
      overlayRef.current = overlay;
      mapInstance.addControl(overlay as unknown as IControl);

      const updateViewContext = () => {
        const center = mapInstance.getCenter();
        setContext((current) => ({
          ...current,
          longitude: center.lng,
          latitude: center.lat,
          zoom: mapInstance.getZoom(),
          bearing: mapInstance.getBearing(),
        }));
      };

      const updatePointerContext = (event: maplibregl.MapMouseEvent) => {
        if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
          setContext((current) => ({
            ...current,
            longitude: event.lngLat.lng,
            latitude: event.lngLat.lat,
          }));
        });
      };

      mapInstance.on("load", () => {
        if (loadTimer) clearTimeout(loadTimer);
        setIsReady(true);
        mapInstance.resize();
      });
      mapInstance.on("move", updateViewContext);
      mapInstance.on("mousemove", updatePointerContext);

      loadTimer = setTimeout(() => {
        if (!mapInstance.loaded()) {
          setError("The city basemap could not be loaded. Check the map connection and try again.");
        }
      }, 15000);
    } catch {
      initializationErrorTimer = setTimeout(() => {
        setError("The geospatial view could not be initialized in this browser.");
      }, 0);
    }

    return () => {
      if (loadTimer) clearTimeout(loadTimer);
      if (initializationErrorTimer) clearTimeout(initializationErrorTimer);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      overlay?.finalize();
      map?.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isReady) return;
    map.setLayoutProperty("base-context", "visibility", baseVisible ? "visible" : "none");
    map.setLayoutProperty("label-context", "visibility", baseVisible ? "visible" : "none");
  }, [baseVisible, isReady]);

  useEffect(() => {
    if (!overlayRef.current || !isReady) return;

    overlayRef.current.setProps({
      layers: [
        boundary &&
          new GeoJsonLayer<BoundaryProperties>({
            id: "karachi-osm-boundary",
            data: boundary,
            filled: true,
            stroked: true,
            getFillColor: [115, 156, 144, 10],
            getLineColor: [177, 214, 202, 115],
            getLineWidth: 1,
            lineWidthUnits: "pixels",
            lineWidthMinPixels: 1,
            pickable: false,
          }),
        roads &&
          new GeoJsonLayer<RoadProperties>({
            id: "karachi-osm-major-roads",
            data: roads,
            visible: roadsVisible,
            filled: false,
            stroked: true,
            getLineColor: (feature) => roadColor(feature.properties),
            getLineWidth: (feature) => roadWidth(feature.properties),
            lineWidthUnits: "pixels",
            lineWidthMinPixels: 0.35,
            lineWidthMaxPixels: 3,
            pickable: false,
          }),
      ].filter(Boolean),
    });
  }, [boundary, isReady, roads, roadsVisible]);

  return (
    <div className="absolute inset-0 bg-[var(--canvas)]">
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive map of Karachi, Pakistan" />

      {!isReady && !error && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-[#07100f]">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative grid size-12 place-items-center rounded-full border border-[var(--border-strong)]">
              <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-[var(--signal)]" />
              <span className="absolute inset-1 rounded-full border border-white/[0.04]" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase">Resolving Karachi</p>
              <p className="mt-1 text-[11px] text-[var(--text-faint)]">Preparing geospatial context</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#07100f]/95 p-6">
          <div className="ct-panel max-w-sm rounded-2xl p-6 text-center">
            <AlertTriangle aria-hidden="true" className="mx-auto mb-4 size-5 text-[var(--text-muted)]" />
            <h2 className="text-sm font-semibold">Map unavailable</h2>
            <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">{error}</p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,16,15,0.42)_0%,transparent_18%,transparent_72%,rgba(7,16,15,0.52)_100%)]" />
      <CoordinateReadout context={context} />
      <GeospatialDataStatus
        status={geospatialStatus}
        roadFeatureCount={roads?.features.length ?? 0}
      />
    </div>
  );
}
