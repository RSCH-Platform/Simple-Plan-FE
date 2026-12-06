// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import DownloadReport from "../../src/features/report/components/DownloadOptions";
import {
  ChartCard,
  NoData,
  MonthlyChart,
  DonutChart,
  CategoryChart,
} from "../../src/features/report/components/ReportCharts";
import {
  InventoryDashboard,
  MaintenanceDashboard,
  DesignDashboard,
} from "../../src/features/report/components/OtherReportDashboard";

afterEach(cleanup);
describe("download options", () => {
  it("validates format, downloads selection and resets on close", () => {
    const download = vi.fn();
    render(<DownloadReport hasData onDownload={download} />);
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Unduh" })[1]);
    expect(screen.getByText("Format laporan harus dipilih!")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Excel"));
    fireEvent.click(screen.getAllByRole("button", { name: "Unduh" })[1]);
    expect(download).toHaveBeenCalledWith("excel");
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    expect((screen.getByLabelText("Excel") as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByLabelText("Tutup pop-up"));
    expect(screen.queryByText("Unduh Laporan")).toBeNull();
  });
  it("shows an empty state when there is no data", () => {
    render(<DownloadReport hasData={false} onDownload={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    expect(screen.getByText("Tidak ada data yang dapat diunduh.")).toBeTruthy();
    expect(screen.queryByLabelText("PDF")).toBeNull();
  });
});
describe("report charts", () => {
  it("renders the card, monthly bars, donut and categories", () => {
    render(
      <ChartCard title="Grafik">
        <MonthlyChart
          data={[
            { label: "Jan", count: 3 },
            { label: "Feb", count: 0 },
          ]}
        />
        <DonutChart
          total={3}
          centerLabel="Tiket"
          segments={[{ label: "Baru", count: 3, color: "red" }]}
        />
        <CategoryChart groups={[{ group: "TIK", items: [{ label: "Jaringan", count: 3 }] }]} />
      </ChartCard>,
    );
    expect(screen.getByRole("heading", { name: "Grafik" })).toBeTruthy();
    expect(screen.getByTitle("Jan: 3 tiket")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Baru: 3" })).toBeTruthy();
    expect(screen.getByTitle("Jaringan: 3")).toBeTruthy();
  });
  it("renders empty chart data safely", () => {
    render(
      <>
        <NoData />
        <MonthlyChart data={[]} />
        <DonutChart total={0} centerLabel="Tiket" segments={[]} />
        <CategoryChart groups={[]} />
      </>,
    );
    expect(screen.getByText("Tidak ada data pada periode yang dipilih.")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Grafik jumlah tiket per bulan" })).toBeTruthy();
  });
});
describe("other dashboards", () => {
  it.each([
    [InventoryDashboard, "Aset per Klasifikasi", "total_aset"],
    [MaintenanceDashboard, "Jadwal Maintenance per Bulan", "jumlah_jadwal"],
    [DesignDashboard, "Request per Bulan", "jumlah_request_masuk"],
  ] as const)("renders dashboard %2$s with data and empty states", (Component, title, totalKey) => {
    const { rerender } = render(
      <Component
        data={{
          summary: { [totalKey]: 1, presentase_jadwal_selesai: 0, rata_rata_waktu_penyelesaian: 0 },
          charts: {},
        }}
        showAll={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(title)).toBeTruthy();
    rerender(
      <Component
        data={{
          summary: { [totalKey]: 0, presentase_jadwal_selesai: 0, rata_rata_waktu_penyelesaian: 0 },
          charts: {},
        }}
        showAll={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getAllByText("Tidak ada data pada periode yang dipilih.").length).toBeGreaterThan(
      0,
    );
  });
  it("toggles additional inventory locations", () => {
    const toggle = vi.fn();
    const data = {
      summary: { total_aset: 10 },
      charts: {
        per_lokasi: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`Lokasi ${i}`, i + 1])),
      },
    };
    const { rerender } = render(
      <InventoryDashboard data={data} showAll={false} onToggle={toggle} />,
    );
    expect(screen.queryByTitle("Lokasi 6")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Show more/ }));
    expect(toggle).toHaveBeenCalledOnce();
    rerender(<InventoryDashboard data={data} showAll onToggle={toggle} />);
    expect(screen.getByTitle("Lokasi 6")).toBeTruthy();
  });
});
