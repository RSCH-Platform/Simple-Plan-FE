import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotificationDrawer from "../../components/NotificationDrawer";
const mocks = vi.hoisted(() => ({ get: vi.fn(), read: vi.fn(), toast: vi.fn() }));
vi.mock("../../services/notificationService", async (original) => ({
  ...(await original<typeof import("../../services/notificationService")>()),
  notificationService: { getNotifications: mocks.get, markAsRead: mocks.read },
}));
vi.mock("@/config/api", () => ({ API_BASE_URL: "/api/v1" }));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
const item = {
  id: "n1",
  title: "Pump repaired",
  subtitle: "Details",
  ticket_id: null,
  nomor_tiket: null,
  url: "/maintenance/7",
  is_read: false,
  created_at: "2025-01-01T00:00:00Z",
};
beforeEach(() => {
  vi.resetAllMocks();
});
describe("NotificationDrawer", () => {
  it("does not fetch while closed and loads an empty list when opened", async () => {
    mocks.get.mockResolvedValue({ data: [], unread_count: 0 });
    const { rerender } = render(
      <MemoryRouter>
        <NotificationDrawer show={false} onClose={vi.fn()} />
      </MemoryRouter>,
    );
    expect(mocks.get).not.toHaveBeenCalled();
    rerender(
      <MemoryRouter>
        <NotificationDrawer show onClose={vi.fn()} />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Tidak ada notifikasi")).toBeInTheDocument();
  });
  it("marks an item read and updates the unread count", async () => {
    const user = userEvent.setup();
    mocks.get.mockResolvedValue({ data: [item], unread_count: 1 });
    mocks.read.mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <NotificationDrawer show onClose={vi.fn()} />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: /Pump repaired/ }));
    await waitFor(() => expect(mocks.read).toHaveBeenCalledWith("n1"));
    expect(await screen.findByRole("button", { name: "Belum dibaca (0)" })).toBeInTheDocument();
  });
  it("shows a load failure", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockRejectedValue(new Error("network"));
    render(
      <MemoryRouter>
        <NotificationDrawer show onClose={vi.fn()} />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Gagal memuat notifikasi.")).toBeInTheDocument();
    log.mockRestore();
  });
  it("retains unread count and reports a failed update", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockResolvedValue({ data: [item], unread_count: 1 });
    mocks.read.mockRejectedValue(new Error("network"));
    render(
      <MemoryRouter>
        <NotificationDrawer show onClose={vi.fn()} />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: /Pump repaired/ }));
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith(
        "Gagal menandai notifikasi sebagai sudah dibaca.",
        "error",
      ),
    );
    expect(screen.getByRole("button", { name: "Belum dibaca (1)" })).toBeInTheDocument();
    log.mockRestore();
  });
});
