import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { MapControls } from "./MapControls";

function MapControlsHarness({ status = "ready" }: { status?: "loading" | "ready" | "error" }) {
  const [baseVisible, setBaseVisible] = useState(true);
  const [roadsVisible, setRoadsVisible] = useState(true);

  return (
    <MapControls
      baseVisible={baseVisible}
      roadsVisible={roadsVisible}
      geospatialStatus={status}
      roadFeatureCount={17992}
      onBaseVisibleChange={setBaseVisible}
      onRoadsVisibleChange={setRoadsVisible}
    />
  );
}

describe("MapControls", () => {
  it("starts with base and road context selected", () => {
    render(<MapControlsHarness />);

    expect(screen.getByRole("button", { name: "Base" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Roads" })).toHaveAttribute("aria-pressed", "true");
  });

  it("toggles road context and keeps risk explicitly unavailable", () => {
    render(<MapControlsHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Roads" }));

    expect(screen.getByRole("button", { name: "Roads" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /Risk layer unavailable/ })).toBeDisabled();
  });

  it("keeps the road overlay unavailable while geographic data is loading", () => {
    render(<MapControlsHarness status="loading" />);

    expect(screen.getByRole("button", { name: "Roads" })).toBeDisabled();
    expect(screen.getByText("Loading validated OSM geography.")).toBeVisible();
  });

  it("contains spatial API failure without disabling the basemap", () => {
    render(<MapControlsHarness status="error" />);

    expect(screen.getByRole("button", { name: "Base" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Roads" })).toBeDisabled();
    expect(screen.getByText(/Spatial API unavailable/)).toBeVisible();
  });
});
