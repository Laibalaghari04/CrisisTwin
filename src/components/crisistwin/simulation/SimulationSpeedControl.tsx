import { Pause } from "lucide-react";
import type { SimulationSpeed } from "@/components/crisistwin/types";

export const SIMULATION_SPEEDS: readonly SimulationSpeed[] = ["paused", 1, 2, 5, 10];

export function getSpeedLabel(speed: SimulationSpeed) {
  return speed === "paused" ? "Pause" : `${speed}×`;
}

interface SimulationSpeedControlProps {
  value: SimulationSpeed;
  onChange: (speed: SimulationSpeed) => void;
}

export function SimulationSpeedControl({ value, onChange }: SimulationSpeedControlProps) {
  return (
    <div
      className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-black/10 p-1"
      role="group"
      aria-label="Simulation speed"
    >
      {SIMULATION_SPEEDS.map((speed) => {
        const selected = value === speed;
        const label = getSpeedLabel(speed);

        return (
          <button
            key={String(speed)}
            type="button"
            onClick={() => onChange(speed)}
            aria-pressed={selected}
            aria-label={speed === "paused" ? "Pause simulation" : `Set speed to ${label}`}
            className={`flex h-8 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[10px] font-semibold tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--signal)] md:min-w-10 ${selected ? "bg-[var(--signal-strong)] text-[#0a1815] shadow-[0_2px_10px_rgba(169,216,200,0.14)]" : "text-[var(--text-muted)] hover:bg-white/[0.06] hover:text-[var(--text)]"}`}
          >
            {speed === "paused" && <Pause aria-hidden="true" className="size-3" />}
            <span className={speed === "paused" ? "hidden xl:inline" : ""}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
