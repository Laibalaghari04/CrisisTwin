import { Layers3 } from "lucide-react";
import type { GeospatialDataStatus } from "./geospatialTypes";

interface MapControlsProps {
  baseVisible: boolean;
  roadsVisible: boolean;
  geospatialStatus: GeospatialDataStatus;
  roadFeatureCount: number;
  onBaseVisibleChange: (visible: boolean) => void;
  onRoadsVisibleChange: (visible: boolean) => void;
}

const toggleClass =
  "flex min-w-[52px] items-center justify-between gap-2 rounded-lg border px-2 py-2 text-[9px] font-semibold tracking-[0.11em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--signal)]";

export function MapControls({
  baseVisible,
  roadsVisible,
  geospatialStatus,
  roadFeatureCount,
  onBaseVisibleChange,
  onRoadsVisibleChange,
}: MapControlsProps) {
  const roadsAvailable = geospatialStatus === "ready";
  const activeLayerCount = Number(baseVisible) + Number(roadsVisible && roadsAvailable);

  return (
    <section
      className="ct-panel absolute top-[78px] right-4 z-10 w-[186px] rounded-2xl p-2.5 md:top-[84px] md:right-5"
      aria-labelledby="layers-title"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Layers3 aria-hidden="true" className="size-3.5 text-[var(--signal)]" />
          <h2 id="layers-title" className="text-[10px] font-semibold tracking-[0.16em] text-[var(--text-muted)] uppercase">
            Map layers
          </h2>
        </div>
        <span className="font-mono text-[9px] text-[var(--text-faint)]">
          {String(activeLayerCount).padStart(2, "0")}/03
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          aria-pressed={baseVisible}
          onClick={() => onBaseVisibleChange(!baseVisible)}
          className={`${toggleClass} flex-col ${baseVisible ? "border-[var(--border-strong)] bg-[rgba(169,216,200,0.12)] text-[var(--signal-strong)]" : "border-transparent bg-white/[0.035] text-[var(--text-muted)] hover:bg-white/[0.07]"}`}
        >
          <span className="size-1.5 rounded-full bg-current" />
          Base
        </button>
        <button
          type="button"
          aria-pressed={roadsVisible}
          disabled={!roadsAvailable}
          onClick={() => onRoadsVisibleChange(!roadsVisible)}
          className={`${toggleClass} flex-col ${!roadsAvailable ? "cursor-wait border-transparent bg-white/[0.02] text-[var(--text-faint)] opacity-65" : roadsVisible ? "border-[var(--border-strong)] bg-[rgba(169,216,200,0.12)] text-[var(--signal-strong)]" : "border-transparent bg-white/[0.035] text-[var(--text-muted)] hover:bg-white/[0.07]"}`}
        >
          <span className="h-0.5 w-3 rounded-full bg-current" />
          Roads
        </button>
        <button
          type="button"
          disabled
          aria-label="Risk layer unavailable — coming in the flood model phase"
          className={`${toggleClass} flex-col cursor-not-allowed border-transparent bg-white/[0.02] text-[var(--text-faint)] opacity-70`}
        >
          <span className="font-mono text-[7px] leading-none">N/A</span>
          Risk
        </button>
      </div>
      <p className="mt-2 px-1 text-[9px] leading-3.5 text-[var(--text-faint)]">
        {geospatialStatus === "loading" && "Loading validated OSM geography."}
        {geospatialStatus === "ready" &&
          `${roadFeatureCount.toLocaleString()} OSM road features ready.`}
        {geospatialStatus === "error" && "Spatial API unavailable; basemap remains active."}
      </p>
    </section>
  );
}
