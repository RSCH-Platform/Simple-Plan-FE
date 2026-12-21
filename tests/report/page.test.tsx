// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ReportPage from "../../src/features/report/pages/ReportPage";
import ReportFilters from "../../src/features/report/components/ReportFilters";
import { getReport, downloadReport } from "../../src/features/report/services/report.service";
import { getAssetClassifications } from "@/features/inventaris/services/inventarisApi";
import { getAssetLocations } from "@/features/helpdesk-create/services/searchApi";
import type { ReportFilters as Filters } from "../../src/features/report/types/report.types";

vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => ({ user: { role: role.value } }),
}));
const role = vi.hoisted(() => ({ value: "super-admin" }));
vi.mock("../../src/features/report/services/report.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/features/report/services/report.service")>()),
  getReport: vi.fn(),
  downloadReport: vi.fn(),
}));
vi.mock("@/features/inventaris/services/inventarisApi", () => ({
  getAssetClassifications: vi.fn(),
}));
vi.mock("@/features/helpdesk-create/services/searchApi", () => ({ getAssetLocations: vi.fn() }));
vi.mock("@/components/ui/ui-template/DateInput", () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <input type="month" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/components/ui/ui-template/Dropdown", () => ({
  default: ({
    value,
    options,
    onChange,
    sheetTitle,
  }: {
    value: string;
    options: { label: string; value: string }[];
    onChange: (v: string) => void;
    sheetTitle: string;
  }) => (
    <select aria-label={sheetTitle} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
const filters: Filters = {
  module: "helpdesk",
  startDate: "2024-01",
  endDate: "2024-03",
  service: "all",
  classification: "all",
  status: "all",
  location: "all",
};
const report = {
  summary: { jumlah_tiket_masuk: 3, jumlah_tiket_selesai: 2 },
  charts: {
    tiket_per_bulan: [{ bulan: "Jan", jumlah: 3 }],
    status_tiket: { baru: 3 },
    sla: { tercapai: 2, terlambat: 1 },
    tiket_per_kategori: { tik: [{ kategori: "Jaringan", jumlah: 3 }] },
  },
};
beforeEach(() => {
  vi.clearAllMocks();
  role.value = "super-admin";
  vi.mocked(getAssetClassifications).mockResolvedValue([]);
  vi.mocked(getAssetLocations).mockResolvedValue([]);
});
afterEach(cleanup);
const page = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<ReportPage />} />
        <Route path="/unauthorized" element={<p>Unauthorized</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("ReportFilters", () => {
  it("updates service and blocks an invalid period", () => {
    const onChange = vi.fn();
    const onApply = vi.fn();
    const props = { value: filters, onChange, onApply, onDownload: vi.fn(), hasData: true };
    const { rerender } = render(<ReportFilters {...props} />);
    fireEvent.change(screen.getByLabelText("Pilih Jenis Layanan"), { target: { value: "tik" } });
    expect(onChange).toHaveBeenCalledWith({ ...filters, service: "tik" });
    rerender(<ReportFilters {...props} value={{ ...filters, startDate: "2024-04" }} />);
    expect(screen.getByRole("alert").textContent).toContain("Periode akhir tidak boleh lebih awal");
    expect((screen.getByRole("button", { name: "Tampilkan" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(onApply).not.toHaveBeenCalled();
  });
  it("loads inventory lookup options and surfaces lookup errors", async () => {
    vi.mocked(getAssetClassifications).mockResolvedValue([{ id: 7, name: "Komputer" }] as never);
    vi.mocked(getAssetLocations).mockRejectedValue(new Error("offline"));
    render(
      <ReportFilters
        value={{ ...filters, module: "inventaris" }}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onDownload={vi.fn()}
        hasData={false}
      />,
    );
    expect(await screen.findByRole("option", { name: "Komputer" })).toBeTruthy();
    expect((await screen.findByRole("alert")).textContent).toContain("Gagal memuat lokasi");
  });
});
describe("ReportPage integration", () => {
  it("loads the report, applies service filters and downloads the applied report", async () => {
    vi.mocked(getReport).mockResolvedValue(report);
    page();
    expect(screen.getByText("Memuat laporan...")).toBeTruthy();
    expect(await screen.findByTitle("Jan: 3 tiket")).toBeTruthy();
    expect(screen.getByTitle("Jaringan: 3")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Pilih Jenis Layanan"), { target: { value: "tik" } });
    expect(getReport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan" }));
    await waitFor(() => expect(getReport).toHaveBeenCalledTimes(2));
    expect(vi.mocked(getReport).mock.calls[1][0].service).toBe("tik");
    await screen.findByTitle("Jan: 3 tiket");
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    fireEvent.click(screen.getByLabelText("Excel"));
    fireEvent.click(screen.getAllByRole("button", { name: "Unduh" })[1]);
    await waitFor(() =>
      expect(downloadReport).toHaveBeenCalledWith(
        expect.objectContaining({ service: "tik" }),
        "xlsx",
      ),
    );
  });
  it("renders empty data and reports request and download failures", async () => {
    vi.mocked(getReport)
      .mockResolvedValueOnce({ summary: {}, charts: {} })
      .mockRejectedValueOnce(new Error("API gagal"));
    page();
    expect(
      (await screen.findAllByText("Tidak ada data pada periode yang dipilih.")).length,
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan" }));
    expect((await screen.findByRole("alert")).textContent).toContain("API gagal");
  });
  it("switches modules and shows a download failure", async () => {
    vi.mocked(getReport)
      .mockResolvedValueOnce(report)
      .mockResolvedValueOnce({ summary: { total_aset: 1 }, charts: {} });
    vi.mocked(downloadReport).mockRejectedValue(new Error("Unduhan gagal"));
    page();
    await screen.findByTitle("Jan: 3 tiket");
    fireEvent.click(screen.getByRole("button", { name: "Inventaris" }));
    expect(await screen.findByText("Aset per Klasifikasi")).toBeTruthy();
    expect(vi.mocked(getReport).mock.calls[1][0].module).toBe("inventaris");
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    fireEvent.click(screen.getByLabelText("PDF"));
    fireEvent.click(screen.getAllByRole("button", { name: "Unduh" })[1]);
    expect((await screen.findByRole("alert")).textContent).toContain("Unduhan gagal");
  });
  it("enforces role-based access", async () => {
    role.value = "staff";
    const { unmount } = page();
    expect(screen.getByText("Unauthorized")).toBeTruthy();
    expect(getReport).not.toHaveBeenCalled();
    unmount();
    role.value = "koordinator-sarpras";
    vi.mocked(getReport).mockResolvedValue(report);
    page();
    expect(screen.queryByRole("button", { name: "Desain Grafis" })).toBeNull();
    await screen.findByTitle("Jan: 3 tiket");
  });
});
