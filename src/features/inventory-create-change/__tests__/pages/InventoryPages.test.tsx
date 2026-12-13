import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreateInventoryPage from "../../pages/CreateInventoryPage";
import EditInventoryPage from "../../pages/EditInventoryPage";
import { initialForm } from "../../constants/inventoryOptions";
import type { FormState } from "../../types/inventory.types";
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  toast: vi.fn(),
}));
vi.mock("../../services/inventoryService", async (original) => ({
  ...(await original<typeof import("../../services/inventoryService")>()),
  inventoryService: {
    createAsset: mocks.create,
    getAssetById: mocks.get,
    updateAsset: mocks.update,
  },
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
vi.mock("@/config/api", () => ({ API_BASE_URL: "/api/v1" }));
vi.mock("../../components/InventoryForm", () => ({
  default: ({
    onSubmit,
    initialValues,
  }: {
    onSubmit: (form: FormState) => void;
    initialValues: FormState;
  }) => (
    <>
      <p>Classification: {initialValues.classification}</p>
      <button
        onClick={() =>
          onSubmit({
            ...initialForm,
            classification: "6",
            roomLocation: "2",
            itemName: "3",
            purchaseYear: "2025",
            model: " Pump ",
          })
        }
      >
        Submit fixture
      </button>
    </>
  ),
}));
const ref = { id: 6, code: 1, name: "Device", created_at: "", updated_at: "" };
const asset = {
  id: 7,
  asset_code: { full_code: "INV-7", classification: ref, location: ref, item: ref },
  purchase_year: 2024,
  status: "Digunakan",
  condition: "Baik",
};
beforeEach(() => {
  vi.resetAllMocks();
});
describe("inventory pages", () => {
  it("creates an asset and navigates to the category list", async () => {
    const user = userEvent.setup();
    mocks.create.mockResolvedValue({});
    render(
      <MemoryRouter initialEntries={["/create"]}>
        <Routes>
          <Route path="/create" element={<CreateInventoryPage inventoryType="tik" />} />
          <Route path="/inventory/tik" element={<p>Inventory list</p>} />
        </Routes>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Submit fixture" }));
    const body = mocks.create.mock.calls[0][0] as FormData;
    expect(body.get("asset_classification_id")).toBe("6");
    expect(body.get("model_specification")).toBe("Pump");
    expect(await screen.findByText("Inventory list")).toBeInTheDocument();
  });
  it("shows creation failures without navigating", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.create.mockRejectedValue(new Error("Save failed"));
    render(
      <MemoryRouter>
        <CreateInventoryPage inventoryType="sarpras" />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Submit fixture" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Save failed", "error"));
    log.mockRestore();
  });
  it("loads an asset, maps values and updates it", async () => {
    const user = userEvent.setup();
    mocks.get.mockResolvedValue(asset);
    mocks.update.mockResolvedValue({});
    render(
      <MemoryRouter initialEntries={["/edit/7"]}>
        <Routes>
          <Route path="/edit/:id" element={<EditInventoryPage inventoryType="tik" />} />
          <Route path="/inventory/tik/7" element={<p>Asset detail</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("Classification: 6")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Submit fixture" }));
    expect(mocks.update.mock.calls[0][0]).toBe("7");
    expect((mocks.update.mock.calls[0][1] as FormData).get("_method")).toBe("PUT");
    expect(await screen.findByText("Asset detail")).toBeInTheDocument();
  });
  it("shows missing and failed asset IDs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockRejectedValue(new Error("network"));
    const { unmount } = render(
      <MemoryRouter initialEntries={["/edit"]}>
        <Routes>
          <Route path="/edit" element={<EditInventoryPage inventoryType="sarpras" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("ID inventaris tidak ditemukan.")).toBeInTheDocument();
    unmount();
    render(
      <MemoryRouter initialEntries={["/edit/7"]}>
        <Routes>
          <Route path="/edit/:id" element={<EditInventoryPage inventoryType="sarpras" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("Gagal memuat data inventaris.")).toBeInTheDocument();
    log.mockRestore();
  });
});
