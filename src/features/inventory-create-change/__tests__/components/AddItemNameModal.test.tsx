import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AddItemNameModal from "../../components/AddItemNameModal";
const mocks = vi.hoisted(() => ({ create: vi.fn(), toast: vi.fn() }));
vi.mock("../../services/inventoryService", () => ({
  inventoryService: { createItem: mocks.create },
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
beforeEach(() => {
  vi.resetAllMocks();
});
describe("AddItemNameModal", () => {
  it("validates classification and submits a trimmed item", async () => {
    const user = userEvent.setup();
    const saved = vi.fn();
    const close = vi.fn();
    const { rerender } = render(
      <AddItemNameModal
        show
        onClose={close}
        onSaved={saved}
        inventoryType="tik"
        classificationOptions={[{ value: "6", label: "Alat IT" }]}
        defaultClassification=""
      />,
    );
    await user.type(screen.getByPlaceholderText(/Masukkan nama barang/), "Pump");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Klasifikasi wajib dipilih.");
    rerender(
      <AddItemNameModal
        show={false}
        onClose={close}
        onSaved={saved}
        inventoryType="tik"
        classificationOptions={[{ value: "6", label: "Alat IT" }]}
        defaultClassification="6"
      />,
    );
    rerender(
      <AddItemNameModal
        show
        onClose={close}
        onSaved={saved}
        inventoryType="tik"
        classificationOptions={[{ value: "6", label: "Alat IT" }]}
        defaultClassification="6"
      />,
    );
    mocks.create.mockResolvedValue({ id: 2, name: "Pump" });
    await user.type(screen.getByPlaceholderText(/Masukkan nama barang/), " Pump ");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith(6, "Pump"));
    expect(saved).toHaveBeenCalledWith({ id: 2, name: "Pump" });
    expect(close).toHaveBeenCalledOnce();
  });
  it("shows API errors", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.create.mockRejectedValue(new Error("Duplicate"));
    render(
      <AddItemNameModal
        show
        onClose={vi.fn()}
        onSaved={vi.fn()}
        inventoryType="tik"
        classificationOptions={[{ value: "6", label: "Alat IT" }]}
        defaultClassification="6"
      />,
    );
    await user.type(screen.getByPlaceholderText(/Masukkan nama barang/), "Pump");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Duplicate");
    log.mockRestore();
  });
});
