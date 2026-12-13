import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HelpdeskCreateTicketPage from "../../pages/HelpdeskCreateTicketPage";

const api = vi.hoisted(() => ({
  create: vi.fn(),
  locations: vi.fn(),
  assets: vi.fn(),
  search: vi.fn(),
  user: vi.fn(),
}));
vi.mock("../../services/searchApi", () => ({
  createTicket: api.create,
  getAssetLocations: api.locations,
  getAssets: api.assets,
  searchUsersByName: api.search,
}));
vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => ({ user: api.user() }),
}));
beforeEach(() => {
  vi.resetAllMocks();
  api.locations.mockResolvedValue([]);
  api.user.mockReturnValue({ id: 1, nama: "Ayu", unit_user: "Ward", role: "user" });
});
function showPage() {
  render(
    <MemoryRouter>
      <HelpdeskCreateTicketPage />
    </MemoryRouter>,
  );
}
describe("manual ticket creation", () => {
  it("validates the description before sending", async () => {
    const user = userEvent.setup();
    showPage();
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(screen.getByText("Deskripsi kendala wajib diisi!")).toBeInTheDocument();
    expect(api.create).not.toHaveBeenCalled();
  });
  it("submits a ticket and displays the returned number", async () => {
    const user = userEvent.setup();
    api.create.mockResolvedValue({ data: { ticket_number: "T-42" } });
    showPage();
    await user.type(screen.getByPlaceholderText(/Jelaskan secara runtut/), "  Pump stopped  ");
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(api.create).toHaveBeenCalledWith({
      service: "sarpras",
      asset_id: null,
      description: "Pump stopped",
      initial_evidence: null,
    });
    expect(await screen.findByText("T-42")).toBeInTheDocument();
  });
  it("shows a submission failure", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    api.create.mockRejectedValue(new Error("Submission failed"));
    showPage();
    await user.type(screen.getByPlaceholderText(/Jelaskan secara runtut/), "Pump stopped");
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(await screen.findByText("Submission failed")).toBeInTheDocument();
    log.mockRestore();
  });
  it("submits a scanned asset with its service and asset ID", async () => {
    const user = userEvent.setup();
    api.create.mockResolvedValue({ data: { ticket_number: "T-9" } });
    const scannedAsset = {
      id: 9,
      uid: "U9",
      classification: "TIK",
      code: "INV-9",
      name: "Pump",
      brand: "Acme",
      location: "Ward",
    };
    render(
      <MemoryRouter initialEntries={[{ pathname: "/helpdesk/create", state: { scannedAsset } }]}>
        <HelpdeskCreateTicketPage />
      </MemoryRouter>,
    );
    await user.type(screen.getByPlaceholderText(/Jelaskan secara runtut/), "Pump stopped");
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ service: "tik", asset_id: 9, description: "Pump stopped" }),
    );
    expect(await screen.findByText("T-9")).toBeInTheDocument();
  });
  it("prevents duplicate submissions while the request is pending", async () => {
    const user = userEvent.setup();
    let resolve!: (value: object) => void;
    api.create.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    showPage();
    await user.type(screen.getByPlaceholderText(/Jelaskan secara runtut/), "Pump stopped");
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(screen.getByRole("button", { name: "Mengirim..." })).toBeDisabled();
    expect(api.create).toHaveBeenCalledOnce();
    resolve({ data: { ticket_number: "T-10" } });
    expect(await screen.findByText("T-10")).toBeInTheDocument();
  });
  it("includes the selected administrator reporter ID", async () => {
    const user = userEvent.setup();
    api.user.mockReturnValue({ id: 5, nama: "Admin", unit_user: "IT", role: "super-admin" });
    api.create.mockResolvedValue({ data: { ticket_number: "T-11" } });
    showPage();
    await user.type(screen.getByPlaceholderText(/Jelaskan secara runtut/), "Printer stopped");
    await user.click(screen.getByRole("button", { name: "Kirim Tiket" }));
    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ reporter_id: 5, description: "Printer stopped" }),
    );
    expect(await screen.findByText("T-11")).toBeInTheDocument();
  });
});
