import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HelpdeskInventoryDetailPage from "../../pages/HelpdeskInventoryDetailPage";

const api = vi.hoisted(() => ({ asset: vi.fn(), history: vi.fn() }));
vi.mock("../../services/searchApi", () => ({
  getAssetByUid: api.asset,
  getAssetMaintenanceHistories: api.history,
}));
const asset = {
  id: 4,
  uid: "UID-4",
  classification: "equipment",
  status: "active",
  code: "INV-4",
  name: "Pump",
  brand: "Acme",
  location: "Ward",
  detailName: "",
  detailLocation: "",
  fullName: "Pump Acme",
  fullLocation: "Ward",
};
function Destination() {
  const location = useLocation();
  return <p>Selected asset: {location.state.scannedAsset.uid}</p>;
}
function showPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/inventory" element={<HelpdeskInventoryDetailPage />} />
        <Route path="/helpdesk/create" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
}
beforeEach(() => {
  api.asset.mockReset();
  api.history.mockReset();
  api.history.mockResolvedValue([]);
});

describe("inventory detail flow", () => {
  it("loads the scanned asset and passes it to ticket creation", async () => {
    const user = userEvent.setup();
    api.asset.mockResolvedValue(asset);
    showPage("/inventory?uid=UID-4");
    expect(await screen.findByText("Pump Acme")).toBeInTheDocument();
    expect(api.asset).toHaveBeenCalledWith("UID-4");
    await user.click(screen.getByRole("button", { name: "Buat Tiket" }));
    expect(screen.getByText("Selected asset: UID-4")).toBeInTheDocument();
  });
  it("offers a retry after a failed lookup", async () => {
    const user = userEvent.setup();
    api.asset.mockRejectedValueOnce(new Error("Not found")).mockResolvedValueOnce(asset);
    showPage("/inventory?uid=UID-4");
    expect(await screen.findByRole("alert")).toHaveTextContent("Not found");
    expect(screen.getByRole("button", { name: "Buat Tiket" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Coba Lagi" }));
    expect(await screen.findByText("Pump Acme")).toBeInTheDocument();
  });
  it("rejects a missing UID without requesting an asset", async () => {
    showPage("/inventory");
    expect(await screen.findByRole("alert")).toHaveTextContent("UID inventaris tidak ditemukan.");
    expect(api.asset).not.toHaveBeenCalled();
  });
});
