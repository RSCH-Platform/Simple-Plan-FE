import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HelpdeskListPage from "../../pages/HelpdeskListPage";
const load = vi.hoisted(() => vi.fn());
vi.mock("../../services/ticketApi", () => ({ getTickets: load }));
vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: 1, role: "user" } }),
}));
beforeEach(() => {
  load.mockReset();
});
function showPage() {
  render(
    <MemoryRouter initialEntries={["/helpdesk/tik?status=baru"]}>
      <HelpdeskListPage />
    </MemoryRouter>,
  );
}
describe("ticket list", () => {
  it("loads tickets with the route service and status and displays an empty state", async () => {
    load.mockResolvedValue({ data: [], meta: null });
    showPage();
    expect(await screen.findAllByText("Tiket Tidak Ditemukan")).not.toHaveLength(0);
    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({ service: "tik", status: "baru", page: 1, per_page: 15 }),
    );
  });
  it("updates the search request and empty message", async () => {
    const user = userEvent.setup();
    load.mockResolvedValue({ data: [], meta: null });
    showPage();
    await user.type(screen.getAllByPlaceholderText("Cari ID tiket, pelapor...")[0], "pump");
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith(expect.objectContaining({ search: "pump", page: 1 })),
    );
    expect(
      (await screen.findAllByText('Pencarian untuk "pump" tidak membuahkan hasil.')).length,
    ).toBeGreaterThan(0);
  });
  it("shows request errors", async () => {
    load.mockRejectedValue(new Error("List unavailable"));
    showPage();
    expect((await screen.findAllByText("List unavailable")).length).toBeGreaterThan(0);
  });
  it("renders populated tickets, highlights the reporter's ticket and navigates to detail", async () => {
    const user = userEvent.setup();
    const ticket = {
      id: 7,
      ticket_number: "T-7",
      service: "tik",
      reporter: { id: 1, name: "Ayu" },
      unit: { name: "Ward" },
      status: "baru",
      priority: "high",
      created_at: "2026-01-01T00:00:00Z",
    };
    load.mockResolvedValue({ data: [ticket], meta: null });
    render(
      <MemoryRouter initialEntries={["/helpdesk/tik"]}>
        <Routes>
          <Route path="/helpdesk/tik" element={<HelpdeskListPage />} />
          <Route path="/helpdesk/tik/:ticketId" element={<p>Detail destination</p>} />
        </Routes>
      </MemoryRouter>,
    );
    const row = (await screen.findByText("#T-7")).closest("tr");
    expect(row).toHaveClass("bg-yellow-100/70");
    await user.click(screen.getByRole("button", { name: /T-7/ }));
    expect(screen.getByText("Detail destination")).toBeInTheDocument();
  });
  it("requests the selected page", async () => {
    const user = userEvent.setup();
    load.mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 2, from: 1, to: 15, total: 16, per_page: 15 },
    });
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "2" }))[0]);
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })),
    );
  });
});
