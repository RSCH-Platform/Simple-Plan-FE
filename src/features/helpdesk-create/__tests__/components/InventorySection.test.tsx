import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import InventorySection from "../../components/InventorySection";
const api = vi.hoisted(() => ({ locations: vi.fn(), assets: vi.fn() }));
vi.mock("../../services/searchApi", () => ({
  getAssetLocations: api.locations,
  getAssets: api.assets,
}));
const handlers = {
  onUnitChange: vi.fn(),
  onInventoryNumberChange: vi.fn(),
  onInventoryNameChange: vi.fn(),
  onLocationChange: vi.fn(),
  onAssetIdChange: vi.fn(),
};
beforeEach(() => {
  vi.clearAllMocks();
  api.locations.mockResolvedValue([{ id: 3, code: 1, name: "Ward" }]);
  api.assets.mockResolvedValue([
    { id: 9, asset_code: { full_code: "INV-9", location: { id: 3 }, item: { name: "Pump" } } },
  ]);
});
describe("InventorySection", () => {
  it("loads assets at the selected location and selects a unique asset by name", async () => {
    const user = userEvent.setup();
    render(
      <InventorySection
        unit="3"
        inventoryNumber=""
        inventoryName=""
        location="Ward"
        {...handlers}
      />,
    );
    await waitFor(() => expect(api.assets).toHaveBeenCalled());
    await user.click(await screen.findByText("Pilih Nama Inventaris"));
    await user.click((await screen.findAllByText("Pump"))[0]);
    expect(handlers.onInventoryNameChange).toHaveBeenCalledWith("Pump");
    expect(handlers.onInventoryNumberChange).toHaveBeenCalledWith("INV-9");
    expect(handlers.onAssetIdChange).toHaveBeenCalledWith(9);
  });
  it("shows a location loading failure", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    api.locations.mockRejectedValue(new Error("network"));
    render(
      <InventorySection
        unit={null}
        inventoryNumber=""
        inventoryName=""
        location=""
        {...handlers}
      />,
    );
    expect(await screen.findByText("Gagal memuat daftar lokasi inventaris.")).toBeInTheDocument();
    log.mockRestore();
  });
  it("rejects a duplicated inventory number instead of selecting an asset", async () => {
    const user = userEvent.setup();
    api.assets.mockResolvedValue([
      { id: 9, asset_code: { full_code: "INV-9", location: { id: 3 }, item: { name: "Pump" } } },
      { id: 10, asset_code: { full_code: "INV-9", location: { id: 3 }, item: { name: "Pump" } } },
    ]);
    render(
      <InventorySection
        unit="3"
        inventoryNumber=""
        inventoryName=""
        location="Ward"
        {...handlers}
      />,
    );
    await waitFor(() => expect(api.assets).toHaveBeenCalled());
    await user.click(await screen.findByText("Pilih No. Inventaris"));
    await user.click((await screen.findAllByText("INV-9"))[0]);
    expect(
      screen.getByText("Nomor inventaris digunakan oleh lebih dari satu aset."),
    ).toBeInTheDocument();
    expect(handlers.onAssetIdChange).toHaveBeenCalledWith(null);
  });
  it("calls the parent reset handler for a scanned asset", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    const scanned = {
      id: 9,
      uid: "U9",
      classification: "tik",
      status: "active",
      code: "INV-9",
      name: "Pump",
      brand: "Acme",
      location: "Ward",
      detailName: "",
      detailLocation: "",
      fullName: "Pump",
      fullLocation: "Ward",
    };
    render(
      <InventorySection
        unit={null}
        inventoryNumber="INV-9"
        inventoryName="Pump"
        location="Ward"
        scannedAsset={scanned}
        onResetInventory={reset}
        {...handlers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reset Pilihan" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(api.locations).not.toHaveBeenCalled();
  });
});
