import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationMobilePage from "../../pages/NotificationMobilePage";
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
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
function showPage() {
  return render(
    <MemoryRouter initialEntries={["/notifications"]}>
      <Routes>
        <Route path="/notifications" element={<NotificationMobilePage />} />
        <Route path="/dashboard" element={<p>Dashboard destination</p>} />
      </Routes>
    </MemoryRouter>,
  );
}
describe("mobile notifications", () => {
  it("shows empty and error states", async () => {
    mocks.get.mockResolvedValue({ data: [], unread_count: 0 });
    const { unmount } = showPage();
    expect(await screen.findByText("Tidak ada notifikasi")).toBeInTheDocument();
    unmount();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockRejectedValue(new Error("network"));
    showPage();
    expect(await screen.findByText("Gagal memuat notifikasi.")).toBeInTheDocument();
  });
  it("marks unread items, updates the count and emits a synchronization event", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    window.addEventListener("notification:updated", changed);
    try {
      mocks.get.mockResolvedValue({ data: [item], unread_count: 1 });
      mocks.read.mockResolvedValue(undefined);
      showPage();
      await user.click(await screen.findByRole("button", { name: /Pump repaired/ }));
      await waitFor(() => expect(mocks.read).toHaveBeenCalledWith("n1"));
      expect(await screen.findByRole("button", { name: "Belum dibaca (0)" })).toBeInTheDocument();
      expect(changed).toHaveBeenCalledOnce();
      expect(screen.getByRole("link", { name: "Buka halaman terkait" })).toHaveAttribute(
        "href",
        "/maintenance/7",
      );
    } finally {
      window.removeEventListener("notification:updated", changed);
    }
  });
  it("reports a failed read without reducing the unread count", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockResolvedValue({ data: [item], unread_count: 1 });
    mocks.read.mockRejectedValue(new Error("network"));
    showPage();
    await user.click(await screen.findByRole("button", { name: /Pump repaired/ }));
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith(
        "Gagal menandai notifikasi sebagai sudah dibaca.",
        "error",
      ),
    );
    expect(screen.getByRole("button", { name: "Belum dibaca (1)" })).toBeInTheDocument();
  });
  it("returns to the dashboard when no safe origin is provided", async () => {
    const user = userEvent.setup();
    mocks.get.mockResolvedValue({ data: [], unread_count: 0 });
    showPage();
    await user.click(screen.getByRole("button", { name: "Kembali ke halaman sebelumnya" }));
    expect(screen.getByText("Dashboard destination")).toBeInTheDocument();
  });
  it("filters unread items and expands a group beyond five", async () => {
    const user = userEvent.setup();
    const entries = Array.from({ length: 6 }, (_, index) => ({
      ...item,
      id: String(index),
      title: `Notice ${index}`,
      is_read: index === 5,
    }));
    mocks.get.mockResolvedValue({ data: entries, unread_count: 5 });
    showPage();
    expect(
      await screen.findByRole("button", { name: "Tampilkan lebih banyak (1)" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Notice 5")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tampilkan lebih banyak (1)" }));
    expect(screen.getByText("Notice 5")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Belum dibaca (5)" }));
    expect(screen.queryByText("Notice 5")).not.toBeInTheDocument();
  });
});
