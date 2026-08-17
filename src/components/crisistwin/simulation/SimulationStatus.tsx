import { Activity } from "lucide-react";

export function SimulationStatus() {
  return (
    <div className="flex min-w-fit items-center gap-3">
      <div className="grid size-8 place-items-center rounded-lg border border-[var(--border)] bg-white/[0.03]">
        <Activity aria-hidden="true" className="size-3.5 text-[var(--signal)]" />
      </div>
      <div>
        <p className="text-[9px] font-medium tracking-[0.16em] text-[var(--text-faint)] uppercase">Simulation</p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-[var(--status-ready)] shadow-[0_0_0_3px_rgba(129,188,168,0.09)]" />
          <span className="text-[10px] font-semibold tracking-[0.13em] uppercase">Ready</span>
        </div>
      </div>
    </div>
  );
}
