import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AddRoomLocationModal from "../../components/AddRoomLocationModal";
const mocks = vi.hoisted(() => ({ create: vi.fn(), toast: vi.fn() }));
vi.mock("../../services/inventoryService", () => ({
  inventoryService: { createLocation: mocks.create },
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
beforeEach(() => {
  vi.resetAllMocks();
});
describe("AddRoomLocationModal", () => {
  it("rejects whitespace and saves a trimmed location", async () => {
    const user = userEvent.setup();
    const saved = vi.fn();
    const close = vi.fn();
    const location = { id: 3, name: "Ward" };
    mocks.create.mockResolvedValue(location);
    render(<AddRoomLocationModal show onClose={close} onSaved={saved} />);
    await user.type(screen.getByPlaceholderText(/Masukkan lokasi/), "   ");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Lokasi ruangan wajib diisi.");
    await user.clear(screen.getByPlaceholderText(/Masukkan lokasi/));
    await user.type(screen.getByPlaceholderText(/Masukkan lokasi/), "  Ward  ");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith("Ward"));
    expect(saved).toHaveBeenCalledWith(location);
    expect(close).toHaveBeenCalledOnce();
  });
  it("shows an API error and retains the form", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.create.mockRejectedValue(new Error("Duplicate"));
    render(<AddRoomLocationModal show onClose={vi.fn()} onSaved={vi.fn()} />);
    await user.type(screen.getByPlaceholderText(/Masukkan lokasi/), "Ward");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Duplicate");
    log.mockRestore();
  });
});
