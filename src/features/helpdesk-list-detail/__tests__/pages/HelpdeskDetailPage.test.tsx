import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HelpdeskDetailPage from "../../pages/HelpdeskDetailPage";
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  toast: vi.fn(),
  user: vi.fn(),
  options: vi.fn(),
  reject: vi.fn(),
  verify: vi.fn(),
  escalate: vi.fn(),
  classify: vi.fn(),
  assign: vi.fn(),
  officers: vi.fn(),
  handle: vi.fn(),
}));
vi.mock("../../services/ticketApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/ticketApi")>()),
  getTicket: mocks.get,
  getTicketClassificationOptions: mocks.options,
  rejectTicket: mocks.reject,
  verifyTicketResolution: mocks.verify,
  escalateTicket: mocks.escalate,
  classifyTicket: mocks.classify,
  assignTicket: mocks.assign,
  getTicketAssigneeOptions: mocks.officers,
  createTicketHandling: mocks.handle,
}));
vi.mock("@/features/auth-login/services/authStorage", () => ({
  getUser: mocks.user,
  getToken: () => null,
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
vi.mock("@/config/api", () => ({ BACKEND_URL: "http://example.test" }));
const ticket = {
  id: 7,
  ticket_number: "T-7",
  service: "tik",
  category: "Network",
  description: "Pump network is down",
  status: "baru",
  priority: null,
  reporter: { id: 1, name: "Ayu" },
  unit: { id: 1, name: "Ward" },
  assigned_officer: null,
  asset: null,
  created_at: "2026-01-01T00:00:00Z",
  completed_at: null,
  sla_started_at: null,
};
Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockReturnValue({ id: 1, role: "user" });
  mocks.options.mockResolvedValue({ quality_categories: [], it_tags: [], sarpras_categories: [] });
});
afterEach(() => {
  vi.restoreAllMocks();
});
function showPage() {
  render(
    <MemoryRouter initialEntries={["/helpdesk/tik/7"]}>
      <Routes>
        <Route path="/helpdesk/:service/:ticketId" element={<HelpdeskDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}
describe("ticket detail", () => {
  it("loads and displays ticket details for the reporter", async () => {
    mocks.get.mockResolvedValue(ticket);
    showPage();
    expect(await screen.findByText("Pump network is down")).toBeInTheDocument();
    expect(screen.getAllByText(/T-7/).length).toBeGreaterThan(0);
    expect(screen.getByText("Ayu")).toBeInTheDocument();
    expect(mocks.get).toHaveBeenCalledWith("7");
  });
  it("shows the request error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockRejectedValue(new Error("Ticket unavailable"));
    showPage();
    expect(await screen.findByText("Ticket unavailable")).toBeInTheDocument();
    expect(screen.getByText("Tiket Tidak Ditemukan")).toBeInTheDocument();
  });
  it("allows the reporter to approve a completed ticket and disables verification while pending", async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    mocks.get.mockResolvedValue({ ...ticket, status: "terselesaikan" });
    mocks.verify.mockReturnValue(
      new Promise<void>((done) => {
        resolve = done;
      }),
    );
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Setujui Penyelesaian" }))[0]);
    expect(mocks.verify).toHaveBeenCalledWith("7", { is_approved: true });
    expect(screen.getAllByRole("button", { name: "Memproses..." })[0]).toBeDisabled();
    resolve();
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith(
        "Penyelesaian tiket disetujui. Tiket telah ditutup.",
        "success",
      ),
    );
    expect(screen.queryByRole("button", { name: "Setujui Penyelesaian" })).not.toBeInTheDocument();
  });
  it("rejects a resolution with the reporter's reason", async () => {
    const user = userEvent.setup();
    mocks.get.mockResolvedValue({ ...ticket, status: "terselesaikan" });
    mocks.verify.mockResolvedValue({});
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Tolak Penyelesaian" }))[0]);
    await user.type(screen.getByPlaceholderText(/Tuliskan kendala/), " Still broken ");
    await user.click(screen.getAllByRole("button", { name: "Tolak Penyelesaian" }).at(-1)!);
    await waitFor(() =>
      expect(mocks.verify).toHaveBeenCalledWith("7", {
        is_approved: false,
        keterangan_kendala: "Still broken",
      }),
    );
    expect(mocks.toast).toHaveBeenCalledWith(
      "Penyelesaian ditolak. Tiket kembali ke status diproses.",
      "success",
    );
  });
  it("does not show verification to another user", async () => {
    mocks.user.mockReturnValue({ id: 2, role: "user" });
    mocks.get.mockResolvedValue({ ...ticket, status: "terselesaikan" });
    showPage();
    await screen.findByText("Pump network is down");
    expect(screen.queryByRole("button", { name: "Setujui Penyelesaian" })).not.toBeInTheDocument();
  });
  it("rejects a new ticket as an administrator", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get.mockResolvedValue(ticket);
    mocks.reject.mockResolvedValue({});
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Tolak Tiket" }))[0]);
    await user.type(screen.getByPlaceholderText(/Tuliskan alasan penolakan/), " Duplicate ");
    await user.click(screen.getAllByRole("button", { name: "Tolak Tiket" }).at(-1)!);
    await waitFor(() => expect(mocks.reject).toHaveBeenCalledWith("7", { reason: "Duplicate" }));
    expect(mocks.toast).toHaveBeenCalledWith("Tiket berhasil ditolak.", "success");
  });
  it("retains the ticket when rejection fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get.mockResolvedValue(ticket);
    mocks.reject.mockRejectedValue(new Error("Denied"));
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Tolak Tiket" }))[0]);
    await user.type(screen.getByPlaceholderText(/Tuliskan alasan penolakan/), "Duplicate");
    await user.click(screen.getAllByRole("button", { name: "Tolak Tiket" }).at(-1)!);
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Denied", "error"));
    expect(screen.getByPlaceholderText(/Tuliskan alasan penolakan/)).toBeInTheDocument();
  });
  it("classifies a ticket and opens priority assignment", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.options.mockResolvedValue({
      quality_categories: [{ id: 2, name: "Safety" }],
      it_tags: [{ id: 3, name: "Network" }],
      sarpras_categories: [],
    });
    mocks.get
      .mockResolvedValueOnce(ticket)
      .mockResolvedValue({ ...ticket, status: "diklasifikasi" });
    mocks.classify.mockResolvedValue({});
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Klasifikasikan" }))[0]);
    await user.click(screen.getByText("Pilih kategori mutu"));
    await user.click(screen.getByText("Safety"));
    await user.click(screen.getByText("Pilih tags IT"));
    await user.click(screen.getByRole("option", { name: "Network" }));
    await user.click(screen.getAllByRole("button", { name: "Simpan" })[0]);
    await waitFor(() =>
      expect(mocks.classify).toHaveBeenCalledWith("7", {
        quality_category_id: 2,
        it_tag_id: 3,
        custom_it_tag_text: "",
      }),
    );
    expect(await screen.findByRole("button", { name: /Assign Petugas/ })).toBeInTheDocument();
  });
  it("requires priority and officer before saving assignment", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get.mockResolvedValue({ ...ticket, status: "diklasifikasi" });
    showPage();
    await screen.findByRole("button", { name: /Assign Petugas/ });
    await user.click(screen.getAllByRole("button", { name: "Simpan" })[0]);
    expect(mocks.toast).toHaveBeenCalledWith("Tingkat prioritas wajib dipilih.", "error");
    await user.click(screen.getByRole("radio", { name: /High/ }));
    await user.click(screen.getAllByRole("button", { name: "Simpan" })[0]);
    expect(mocks.toast).toHaveBeenCalledWith("Petugas wajib dipilih.", "error");
    expect(mocks.assign).not.toHaveBeenCalled();
  });
  it("assigns the chosen officer and priority", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get
      .mockResolvedValueOnce({ ...ticket, status: "diklasifikasi" })
      .mockResolvedValue({
        ...ticket,
        status: "ditugaskan",
        priority: "high",
        assigned_officer: { id: 4, name: "Budi" },
      });
    mocks.officers.mockResolvedValue([{ id: 4, name: "Budi", role: "Technician", initials: "B" }]);
    mocks.assign.mockResolvedValue({});
    showPage();
    await user.click(await screen.findByRole("button", { name: /Assign Petugas/ }));
    await user.click(await screen.findByRole("button", { name: /Budi/ }));
    await user.click(screen.getByRole("button", { name: "Tugaskan" }));
    await user.click(screen.getByRole("radio", { name: /High/ }));
    await user.click(screen.getAllByRole("button", { name: "Simpan" })[0]);
    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith("7", { assigned_officer_id: 4, priority: "high" }),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Prioritas dan petugas berhasil disimpan.", "success");
  });
  it("escalates a ticket being handled", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get.mockResolvedValue({ ...ticket, status: "diproses" });
    mocks.escalate.mockResolvedValue({});
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Eskalasi" }))[0]);
    await user.click(screen.getByText("Pilih tujuan eskalasi"));
    await user.click(screen.getByText("Vendor"));
    await user.type(
      screen.getByPlaceholderText(/Tuliskan alasan atau catatan/),
      "Specialist needed",
    );
    await user.click(screen.getByRole("button", { name: "Kirim Eskalasi" }));
    await waitFor(() =>
      expect(mocks.escalate).toHaveBeenCalledWith("7", {
        target: "Vendor",
        notes: "Specialist needed",
      }),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Eskalasi tiket berhasil dikirim.", "success");
  });
  it("saves a handling record for an assigned ticket", async () => {
    const user = userEvent.setup();
    mocks.user.mockReturnValue({ id: 2, role: "super-admin" });
    mocks.get.mockResolvedValue({
      ...ticket,
      status: "ditugaskan",
      sla_started_at: "2026-01-02T10:00:00",
    });
    mocks.handle.mockResolvedValue({});
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Tangani" }))[0]);
    fireEvent.change(document.body.querySelectorAll('input[type="datetime-local"]')[1], {
      target: { value: "2026-01-02T11:00" },
    });
    await user.type(screen.getByPlaceholderText(/Tuliskan catatan penanganan/), "Fixed");
    await user.click(screen.getByRole("button", { name: "Kirim" }));
    await waitFor(() =>
      expect(mocks.handle).toHaveBeenCalledWith("7", {
        notes: "Fixed",
        status: "terselesaikan",
        started_at: "2026-01-02T10:00",
        completed_at: "2026-01-02T11:00",
        result_photo: null,
      }),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Penanganan tiket berhasil disimpan.", "success");
  });
  it("keeps the completed ticket available for verification after an API failure", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.get.mockResolvedValue({ ...ticket, status: "terselesaikan" });
    mocks.verify.mockRejectedValue(new Error("Verification failed"));
    showPage();
    await user.click((await screen.findAllByRole("button", { name: "Setujui Penyelesaian" }))[0]);
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Verification failed", "error"));
    expect(screen.getAllByRole("button", { name: "Setujui Penyelesaian" })[0]).toBeEnabled();
  });
});
