import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ReportFilters from "../../components/ReportFilters";
import type { ReportFilters as Filters } from "../../types/report.types";
const mocks = vi.hoisted(() => ({
  user: { role: "super-admin" },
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
const base: Filters = {
  module: "helpdesk",
  startDate: "2024-01",
  endDate: "2024-03",
  service: "all",
  classification: "all",
  status: "all",
  location: "all",
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user = { role: "super-admin" };
  mocks.classifications.mockResolvedValue([
    { id: 1, name: "Alat IT" },
    { id: 2, name: "Sarpras" },
  ]);
  mocks.locations.mockResolvedValue([{ id: 3, name: "Fictional room" }]);
});
describe("report filters", () => {
  it("changes helpdesk service and preserves other filters", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <ReportFilters
        value={base}
        onChange={change}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData
      />,
    );
    await user.click(screen.getByRole("button", { name: "Semua" }));
    await user.click(screen.getAllByRole("option", { name: "TIK" })[0]);
    expect(change).toHaveBeenCalledWith({ ...base, service: "tik" });
  });
  it("disables applying a reversed period and displays an error", () => {
    render(
      <ReportFilters
        value={{ ...base, startDate: "2024-04" }}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData
      />,
    );
    expect(screen.getByRole("button", { name: "Tampilkan" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Periode akhir tidak boleh lebih awal");
  });
  it("loads inventory classifications and location options", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <ReportFilters
        value={{ ...base, module: "inventaris" }}
        onChange={change}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData
      />,
    );
    await waitFor(() => expect(mocks.locations).toHaveBeenCalled());
    const buttons = screen.getAllByRole("button", { name: "Semua" });
    await user.click(buttons[0]);
    await user.click(screen.getAllByRole("option", { name: "Sarpras" })[0]);
    expect(change).toHaveBeenCalledWith({ ...base, module: "inventaris", classification: "2" });
  });
  it("restricts service choices for a Sarpras coordinator", async () => {
    const user = userEvent.setup();
    mocks.user = { role: "koordinator-sarpras" };
    render(
      <ReportFilters
        value={base}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData
      />,
    );
    await user.click(screen.getByRole("button", { name: "Sarpras" }));
    expect(screen.getAllByRole("option", { name: "Sarpras" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("option", { name: "TIK" })).not.toBeInTheDocument();
  });
  it("shows lookup errors", async () => {
    mocks.classifications.mockRejectedValue(new Error("offline"));
    render(
      <ReportFilters
        value={{ ...base, module: "maintenance" }}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal memuat klasifikasi.");
  });
});
