import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { SimulationSpeed } from "@/components/crisistwin/types";
import { SimulationSpeedControl, getSpeedLabel } from "./SimulationSpeedControl";

function SpeedHarness() {
  const [speed, setSpeed] = useState<SimulationSpeed>("paused");
  return <SimulationSpeedControl value={speed} onChange={setSpeed} />;
}

describe("SimulationSpeedControl", () => {
  it("defaults to a visibly selected paused state", () => {
    render(<SpeedHarness />);
    expect(screen.getByRole("button", { name: "Pause simulation" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Set speed to 1×" })).toHaveAttribute("aria-pressed", "false");
  });

  it("changes the selected simulation speed locally", () => {
    render(<SpeedHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Set speed to 5×" }));
    expect(screen.getByRole("button", { name: "Set speed to 5×" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Pause simulation" })).toHaveAttribute("aria-pressed", "false");
  });

  it("formats paused and numeric speed labels", () => {
    expect(getSpeedLabel("paused")).toBe("Pause");
    expect(getSpeedLabel(10)).toBe("10×");
  });
});
