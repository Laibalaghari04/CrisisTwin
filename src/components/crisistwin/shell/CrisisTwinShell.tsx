"use client";

import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import { useState } from "react";
import type { SimulationSpeed } from "@/components/crisistwin/types";
import { MapControls } from "../map/MapControls";
import { useKarachiGeospatialData } from "../map/useKarachiGeospatialData";
import { SimulationClock } from "../simulation/SimulationClock";
import { SimulationSpeedControl, getSpeedLabel } from "../simulation/SimulationSpeedControl";
import { SimulationStatus } from "../simulation/SimulationStatus";

const CrisisMap = dynamic(
  () => import("../map/CrisisMap").then((module) => module.CrisisMap),
  { ssr: false },
);

export function CrisisTwinShell() {
  const [speed, setSpeed] = useState<SimulationSpeed>("paused");
  const [baseVisible, setBaseVisible] = useState(true);
  const [roadsVisible, setRoadsVisible] = useState(true);
  const geospatialData = useKarachiGeospatialData();

  return (
    <main className="relative h-[100dvh] min-h-[560px] w-screen overflow-hidden bg-[var(--canvas)]">
      <CrisisMap
        baseVisible={baseVisible}
        roadsVisible={roadsVisible}
        boundary={geospatialData.boundary}
        roads={geospatialData.roads}
        geospatialStatus={geospatialData.status}
      />

      <header className="ct-panel absolute top-3 right-3 left-3 z-20 flex h-[58px] items-center justify-between rounded-2xl px-3.5 md:top-4 md:right-4 md:left-4 md:h-[62px] md:px-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] bg-white/[0.04]">
            <span className="font-mono text-[10px] font-semibold tracking-[-0.06em] text-[var(--signal-strong)]">CT</span>
            <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full border-2 border-[#0b1715] bg-[var(--status-ready)]" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-[0.11em] uppercase md:text-[15px]">CrisisTwin</h1>
            <p className="mt-0.5 truncate text-[10px] tracking-[0.05em] text-[var(--text-muted)] md:text-[11px]">Karachi Urban Flood Scenario</p>
          </div>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <div className="hidden items-center gap-2 text-[9px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase sm:flex">
            <span className="size-1.5 rounded-full bg-[var(--status-ready)]" />
            Simulation ready
          </div>
          <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />
          <div className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-3.5 text-[var(--signal)]" />
            <div className="text-right">
              <p className="text-[10px] font-semibold tracking-[0.08em] uppercase md:text-[11px]">Karachi</p>
              <p className="hidden text-[9px] text-[var(--text-faint)] sm:block">Pakistan</p>
            </div>
          </div>
        </div>
      </header>

      <MapControls
        baseVisible={baseVisible}
        roadsVisible={roadsVisible}
        geospatialStatus={geospatialData.status}
        roadFeatureCount={geospatialData.roads?.features.length ?? 0}
        onBaseVisibleChange={setBaseVisible}
        onRoadsVisibleChange={setRoadsVisible}
      />

      <section
        className="ct-panel absolute right-3 bottom-3 left-3 z-20 flex h-[92px] items-center gap-3 rounded-2xl px-3 md:right-4 md:bottom-4 md:left-4 md:h-[96px] md:gap-5 md:px-5"
        aria-label="Simulation controls"
      >
        <SimulationStatus />
        <span className="hidden h-9 w-px shrink-0 bg-[var(--border)] sm:block" />

        <div className="hidden min-w-0 flex-1 md:block">
          <div className="mb-2 flex items-center justify-between text-[9px] tracking-[0.13em] text-[var(--text-faint)] uppercase">
            <span>Scenario time</span>
            <span>{getSpeedLabel(speed)}</span>
          </div>
          <div className="relative h-px w-full bg-[var(--border-strong)]">
            <span className="absolute top-1/2 left-0 size-2 -translate-y-1/2 rounded-full border border-[var(--signal-strong)] bg-[#132522] shadow-[0_0_0_4px_rgba(169,216,200,0.08)]" />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2.5 md:gap-4">
          <SimulationSpeedControl value={speed} onChange={setSpeed} />
          <span className="hidden h-9 w-px bg-[var(--border)] lg:block" />
          <SimulationClock />
        </div>
      </section>

      <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-2 text-[8px] tracking-[0.18em] text-white/25 uppercase xl:flex">
        <span className="h-px w-5 bg-white/20" />
        Karachi operational area
        <span className="h-px w-5 bg-white/20" />
      </div>
    </main>
  );
}
