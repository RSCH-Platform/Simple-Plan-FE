import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MaintenanceHistorySection from "../../components/MaintenanceHistorySection";

const load = vi.fn();
vi.mock("../../services/searchApi", () => ({
  getAssetMaintenanceHistories: (...args: unknown[]) => load(...args),
}));
beforeEach(() => {
  load.mockReset();
});

describe("MaintenanceHistorySection", () => {
  it("does not request history without a valid asset", () => {
    const { container } = render(<MaintenanceHistorySection assetId={0} />);
    expect(container).toBeEmptyDOMElement();
    expect(load).not.toHaveBeenCalled();
  });
  it("shows loading then the empty state", async () => {
    load.mockResolvedValue([]);
    render(<MaintenanceHistorySection assetId={12} />);
    expect(screen.getByText("Memuat riwayat maintenance...")).toBeInTheDocument();
    expect(await screen.findByText("Belum Ada Riwayat Maintenance")).toBeInTheDocument();
  });
  it("shows returned maintenance details", async () => {
    load.mockResolvedValue([
      {
        id: 1,
        executed_at: "2026-01-02T00:00:00Z",
        work_description: "Replaced filter",
        post_maintenance_condition: "Working",
        executor_name: "Ayu",
      },
    ]);
    render(<MaintenanceHistorySection assetId="12" />);
    expect(await screen.findByText("Replaced filter")).toBeInTheDocument();
    expect(screen.getByText("Working")).toBeInTheDocument();
    expect(screen.getByText(/Ayu/)).toBeInTheDocument();
  });
  it("displays an error if loading fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    load.mockRejectedValue(new Error("network"));
    render(<MaintenanceHistorySection assetId={12} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal memuat riwayat maintenance.");
    log.mockRestore();
  });
});
