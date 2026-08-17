import type { StyleSpecification } from "maplibre-gl";

const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export const KARACHI_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    "carto-dark-base": {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: CARTO_ATTRIBUTION,
      maxzoom: 20,
    },
    "carto-label-context": {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: CARTO_ATTRIBUTION,
      maxzoom: 20,
    },
  },
  layers: [
    { id: "background", type: "background", paint: { "background-color": "#07100f" } },
    {
      id: "base-context",
      type: "raster",
      source: "carto-dark-base",
      paint: {
        "raster-opacity": 0.98,
        "raster-saturation": -0.48,
        "raster-contrast": 0.22,
        "raster-brightness-min": 0.04,
        "raster-brightness-max": 0.88,
      },
    },
    {
      id: "label-context",
      type: "raster",
      source: "carto-label-context",
      paint: {
        "raster-opacity": 0.86,
        "raster-saturation": -0.4,
        "raster-brightness-max": 0.95,
      },
    },
  ],
};
