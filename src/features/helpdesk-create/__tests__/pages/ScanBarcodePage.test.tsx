import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ScanBarcodePage from "../../pages/ScanBarcodePage";
vi.mock("../../components/BarcodeScanner", () => ({
  default: ({ onScanSuccess }: { onScanSuccess: (value: string) => void }) => (
    <>
      <button onClick={() => onScanSuccess("  ")}>Empty scan</button>
      <button onClick={() => onScanSuccess(" A/B ")}>Scan</button>
    </>
  ),
}));
function Destination() {
  const location = useLocation();
  return <p>{location.search}</p>;
}
describe("ScanBarcodePage", () => {
  it("ignores blank scans and navigates with the encoded UID", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/scan"]}>
        <Routes>
          <Route path="/scan" element={<ScanBarcodePage />} />
          <Route path="/helpdesk/inventory-detail" element={<Destination />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Empty scan" }));
    expect(screen.getByRole("button", { name: "Scan" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Scan" }));
    expect(screen.getByText("?uid=A%2FB")).toBeInTheDocument();
  });
});
