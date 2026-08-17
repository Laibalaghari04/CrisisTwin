import { AlertTriangle, Database, LoaderCircle } from "lucide-react";
import type { GeospatialDataStatus as Status } from "./geospatialTypes";

interface GeospatialDataStatusProps {
  status: Status;
  roadFeatureCount: number;
}

export function GeospatialDataStatus({
  status,
  roadFeatureCount,
}: GeospatialDataStatusProps) {
  const isLoading = status === "loading";
  const isReady = status === "ready";

  return (
    <div
      className="ct-panel-soft pointer-events-none absolute right-4 bottom-[114px] z-10 hidden items-center gap-2 rounded-lg px-2.5 py-2 text-[9px] tracking-[0.12em] text-[var(--text-faint)] uppercase lg:flex"
      role="status"
      aria-live="polite"
    >
      {isLoading ? (
        <LoaderCircle aria-hidden="true" className="size-3 animate-spin text-[var(--signal)]" />
      ) : isReady ? (
        <Database aria-hidden="true" className="size-3 text-[var(--signal)]" />
      ) : (
        <AlertTriangle aria-hidden="true" className="size-3 text-[var(--text-muted)]" />
      )}
      {isLoading && "Loading OSM geography"}
      {isReady && `OSM geography · ${roadFeatureCount.toLocaleString()} roads`}
      {status === "error" && "Spatial API unavailable"}
    </div>
  );
}
