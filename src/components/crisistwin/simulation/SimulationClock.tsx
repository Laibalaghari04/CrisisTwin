import { Clock3 } from "lucide-react";

export function SimulationClock() {
  return (
    <div className="flex items-center gap-2.5" aria-label="Simulation clock, 00:00">
      <Clock3 aria-hidden="true" className="size-3.5 text-[var(--text-faint)]" />
      <span className="font-mono text-lg font-medium tracking-[0.08em] tabular-nums text-[var(--text)] md:text-xl">
        00:00
      </span>
    </div>
  );
}
