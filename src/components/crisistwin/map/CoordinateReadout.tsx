import { Compass, LocateFixed } from "lucide-react";
import type { MapContextState } from "@/components/crisistwin/types";

interface CoordinateReadoutProps {
  context: MapContextState;
}

function formatCoordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(4)}°${value >= 0 ? positive : negative}`;
}

export function CoordinateReadout({ context }: CoordinateReadoutProps) {
  return (
    <div
      className="ct-panel-soft pointer-events-none absolute bottom-[114px] left-4 z-10 flex items-center gap-3 rounded-xl px-3 py-2 text-[10px] tracking-[0.12em] text-[var(--text-muted)] uppercase md:bottom-[120px] md:left-5"
      aria-live="polite"
    >
      <LocateFixed aria-hidden="true" className="size-3.5 text-[var(--signal)]" />
      <span className="font-mono tabular-nums text-[var(--text)]">
        {formatCoordinate(context.latitude, "N", "S")} · {" "}
        {formatCoordinate(context.longitude, "E", "W")}
      </span>
      <span className="hidden h-3 w-px bg-[var(--border-strong)] sm:block" />
      <span className="hidden font-mono tabular-nums sm:inline">Z {context.zoom.toFixed(1)}</span>
      <span className="hidden items-center gap-1 font-mono tabular-nums lg:flex">
        <Compass aria-hidden="true" className="size-3" />
        {Math.round((context.bearing + 360) % 360)}°
      </span>
    </div>
  );
}
