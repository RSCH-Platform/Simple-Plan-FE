import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryChart, DonutChart, MonthlyChart } from "../../components/ReportCharts";

describe("report charts", () => {
  it("shows an empty message when monthly data is absent", () => {
    render(<MonthlyChart data={[]} />);
    expect(screen.getByText("Tidak ada data pada periode yang dipilih.")).toBeInTheDocument();
  });
  it("exposes monthly data to keyboard users and displays a tooltip on focus", () => {
    render(
      <MonthlyChart
        data={[
          { label: "2024-01", count: 5 },
          { label: "2024-02", count: 0 },
        ]}
      />,
    );
    const point = screen.getByLabelText(/Januari 2024, Jumlah tiket: 5/);
    fireEvent.focus(point);
    expect(screen.getByText("Januari 2024")).toBeInTheDocument();
    expect(screen.getByLabelText(/Februari 2024, Jumlah tiket: 0/)).toBeInTheDocument();
  });
  it("shows donut categories and totals", () => {
    render(
      <DonutChart
        total={5}
        centerLabel="Tiket"
        segments={[
          { label: "Baru", count: 3, color: "#000000" },
          { label: "Selesai", count: 2, color: "#ffffff" },
        ]}
      />,
    );
    expect(screen.getAllByText("Baru").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Selesai").length).toBeGreaterThan(0);
    expect(screen.getByText("Tiket")).toBeInTheDocument();
  });
  it("renders category group labels and counts", () => {
    render(<CategoryChart groups={[{ group: "TIK", items: [{ label: "Printer", count: 4 }] }]} />);
    expect(screen.getByText("TIK")).toBeInTheDocument();
    expect(screen.getByText("Printer")).toBeInTheDocument();
  });
});
