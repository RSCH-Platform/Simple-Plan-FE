import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReportPage from "../../pages/ReportPage";
const mocks = vi.hoisted(() => ({
  user: { role: "super-admin" },
  report: vi.fn(),
  download: vi.fn(),
  classifications: vi.fn(),
  locations: vi.fn(),
}));
vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user }),
}));
vi.mock("@/features/inventaris/services/inventarisApi", () => ({
  getAssetClassifications: mocks.classifications,
}));
vi.mock("@/features/helpdesk-create/services/searchApi", () => ({
  getAssetLocations: mocks.locations,
}));
vi.mock("../../services/report.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/report.service")>()),
  getReport: mocks.report,
  downloadReport: mocks.download,
}));
function showPage() {
  render(
    <MemoryRouter initialEntries={["/reports"]}>
      <Routes>
        <Route path="/reports" element={<ReportPage />} />
        <Route path="/unauthorized" element={<p>Unauthorized</p>} />
      </Routes>
    </MemoryRouter>,
  );
}
const originalScrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user = { role: "super-admin" };
  mocks.classifications.mockResolvedValue([]);
  mocks.locations.mockResolvedValue([]);
  mocks.report.mockImplementation(async (filters: { module: string }) => ({
    summary: { jumlah_tiket_masuk: 5, total_aset: 3, jumlah_jadwal: 2, jumlah_request_masuk: 4 },
    charts: filters.module === "helpdesk" ? { status_tiket: { baru: 5 } } : {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("scrollTo", vi.fn());
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (originalScrollIntoView)
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", originalScrollIntoView);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});
describe("report page workflows", () => {
  it("loads the default helpdesk summary", async () => {
    showPage();
    expect(screen.getByText("Memuat laporan...")).toBeInTheDocument();
    expect(await screen.findByText("Tiket Masuk")).toBeInTheDocument();
    expect(mocks.report).toHaveBeenCalledWith(
      expect.objectContaining({ module: "helpdesk", service: "all" }),
      expect.any(AbortSignal),
    );
  });
  it.each([
    ["Inventaris", "inventaris", "Total Aset"],
    ["Maintenance", "maintenance", "Jumlah Jadwal"],
    ["Desain Grafis", "desain-grafis", "Request Masuk"],
  ])("switches to %s reports", async (tab, module, label) => {
    const user = userEvent.setup();
    showPage();
    await screen.findByText("Tiket Masuk");
    await user.click(screen.getByRole("button", { name: tab }));
    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(mocks.report).toHaveBeenLastCalledWith(
      expect.objectContaining({ module }),
      expect.any(AbortSignal),
    );
  });
  it("limits coordinator reports to Sarpras and hides design", async () => {
    mocks.user = { role: "koordinator-sarpras" };
    showPage();
    await screen.findByText("Tiket Masuk");
    expect(mocks.report).toHaveBeenCalledWith(
      expect.objectContaining({ service: "sarpras" }),
      expect.any(AbortSignal),
    );
    expect(screen.queryByRole("button", { name: "Desain Grafis" })).not.toBeInTheDocument();
  });
  it("redirects roles without report access", async () => {
    mocks.user = { role: "user" };
    showPage();
    expect(await screen.findByText("Unauthorized")).toBeInTheDocument();
    expect(mocks.report).not.toHaveBeenCalled();
  });
  it("displays a report request error", async () => {
    mocks.report.mockRejectedValue(new Error("Report unavailable"));
    showPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Report unavailable");
  });
  it("exports Excel using the applied filters", async () => {
    const user = userEvent.setup();
    mocks.download.mockResolvedValue(undefined);
    showPage();
    await screen.findByText("Tiket Masuk");
    await user.click(screen.getByRole("button", { name: "Unduh" }));
    await user.click(screen.getByRole("radio", { name: "Excel" }));
    await user.click(screen.getAllByRole("button", { name: "Unduh" }).at(-1)!);
    await waitFor(() =>
      expect(mocks.download).toHaveBeenCalledWith(
        expect.objectContaining({ module: "helpdesk", service: "all" }),
        "xlsx",
      ),
    );
  });
  it("applies a selected helpdesk service before fetching", async () => {
    const user = userEvent.setup();
    showPage();
    await screen.findByText("Tiket Masuk");
    await user.click(screen.getByRole("button", { name: "Semua" }));
    await user.click(screen.getAllByRole("option", { name: "TIK" })[0]);
    expect(mocks.report).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Tampilkan" }));
    await waitFor(() =>
      expect(mocks.report).toHaveBeenLastCalledWith(
        expect.objectContaining({ module: "helpdesk", service: "tik" }),
        expect.any(AbortSignal),
      ),
    );
  });
  it("displays a failed PDF export", async () => {
    const user = userEvent.setup();
    mocks.download.mockRejectedValue(new Error("Export failed"));
    showPage();
    await screen.findByText("Tiket Masuk");
    await user.click(screen.getByRole("button", { name: "Unduh" }));
    await user.click(screen.getByRole("radio", { name: "PDF" }));
    await user.click(screen.getAllByRole("button", { name: "Unduh" }).at(-1)!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Export failed");
    expect(mocks.download).toHaveBeenCalledWith(
      expect.objectContaining({ module: "helpdesk" }),
      "pdf",
    );
  });
});
