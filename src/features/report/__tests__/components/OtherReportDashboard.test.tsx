import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  DesignDashboard,
  InventoryDashboard,
  MaintenanceDashboard,
} from "../../components/OtherReportDashboard";

describe("other report dashboards", () => {
  it("displays inventory totals and category charts", () => {
    render(
      <InventoryDashboard
        data={{
          summary: { total_aset: 5, total_rusak: 2 },
          charts: {
            per_klasifikasi: { "Alat IT": 5 },
            per_kondisi: { Baik: 3 },
            per_lokasi: { IGD: 5 },
          },
        }}
        showAll={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("Total Aset")).toBeInTheDocument();
    expect(screen.getByText("Aset per Klasifikasi")).toBeInTheDocument();
    expect(screen.getAllByText("Alat IT").length).toBeGreaterThan(0);
  });
  it("renders zero-valued maintenance summaries and empty charts", () => {
    render(
      <MaintenanceDashboard
        data={{ summary: {}, charts: {} }}
        showAll={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("Jumlah Jadwal")).toBeInTheDocument();
    expect(screen.getByText("Jadwal Maintenance per Bulan")).toBeInTheDocument();
    expect(screen.getAllByText("Tidak ada data pada periode yang dipilih.").length).toBeGreaterThan(
      0,
    );
  });
  it("displays design request summaries and statuses", () => {
    render(
      <DesignDashboard
        data={{
          summary: { jumlah_request_masuk: 4 },
          charts: { status_request: { Baru: 4 }, request_per_jenis_desain: { Poster: 4 } },
        }}
        showAll={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("Request Masuk")).toBeInTheDocument();
    expect(screen.getByText("Status Request")).toBeInTheDocument();
    expect(screen.getAllByText("Baru").length).toBeGreaterThan(0);
  });
});
