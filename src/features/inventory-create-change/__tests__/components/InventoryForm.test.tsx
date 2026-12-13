import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import InventoryForm from "../../components/InventoryForm";
import { initialForm } from "../../constants/inventoryOptions";
const api = vi.hoisted(() => ({ classifications: vi.fn(), locations: vi.fn(), items: vi.fn() }));
vi.mock("../../services/inventoryService", () => ({
  inventoryService: {
    getClassifications: api.classifications,
    getLocations: api.locations,
    getItems: api.items,
  },
}));
beforeEach(() => {
  vi.resetAllMocks();
  api.classifications.mockResolvedValue([
    { id: 6, name: "Alat IT" },
    { id: 4, name: "Alat Medis" },
  ]);
  api.locations.mockResolvedValue([]);
  api.items.mockResolvedValue([]);
});
describe("InventoryForm", () => {
  it("validates required relations and the TIK invoice", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(
      <InventoryForm
        mode="create"
        inventoryType="tik"
        initialValues={initialForm}
        onSubmit={submit}
      />,
    );
    await waitFor(() => expect(api.classifications).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: /Simpan/ }));
    expect(screen.getByText("Lokasi Ruangan wajib diisi!")).toBeInTheDocument();
    expect(screen.getByText("Nama Barang wajib diisi!")).toBeInTheDocument();
    expect(screen.getByText("Invoice wajib diunggah!")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });
  it("validates invalid purchase years and shows edit identity", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(
      <InventoryForm
        mode="edit"
        inventoryType="sarpras"
        initialValues={{
          ...initialForm,
          classification: "4",
          roomLocation: "2",
          itemName: "3",
          purchaseYear: "1800",
        }}
        inventoryId="7"
        inventoryNumber="INV-7"
        onSubmit={submit}
      />,
    );
    expect(screen.getByText("INV-7")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Simpan/ }));
    expect(submit).not.toHaveBeenCalled();
  });
  it("submits a valid edit and disables repeated submission while pending", async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const submit = vi.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done;
        }),
    );
    render(
      <InventoryForm
        mode="edit"
        inventoryType="sarpras"
        initialValues={{
          ...initialForm,
          classification: "4",
          roomLocation: "2",
          itemName: "3",
          purchaseYear: "2024",
        }}
        onSubmit={submit}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        classification: "4",
        roomLocation: "2",
        itemName: "3",
        purchaseYear: "2024",
      }),
    );
    expect(screen.getByRole("button", { name: "Menyimpan..." })).toBeDisabled();
    resolve();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Simpan Perubahan" })).toBeEnabled(),
    );
    expect(submit).toHaveBeenCalledOnce();
  });
});
