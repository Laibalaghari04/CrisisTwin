export type SimulationSpeed = "paused" | 1 | 2 | 5 | 10;
export type SimulationStatus = "ready";
export type MapLayerId = "base" | "roads" | "risk";

export interface MapContextState {
  longitude: number;
  latitude: number;
  zoom: number;
  bearing: number;
}
