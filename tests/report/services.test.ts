// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getReport,
  downloadReport,
  reportParams,
} from "../../src/features/report/services/report.service";
import {
  getInventoryAssets,
  getWorkItems,
  getOtherReportRows,
  maintenanceItems,
} from "../../src/features/report/services/otherReport.service";
import type { ReportFilters } from "../../src/features/report/types/report.types";

vi.mock("@/lib/apiFetch", () => ({ apiFetch: vi.fn() }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: vi.fn(() => "token") }));
import { apiFetch } from "@/lib/apiFetch";
const filters: ReportFilters = {
  module: "helpdesk",
  startDate: "2024-02",
  endDate: "2024-02",
  service: "all",
  classification: "all",
  status: "all",
  location: "all",
};
const mockFetch = vi.mocked(apiFetch);
beforeEach(() => mockFetch.mockReset());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("report service", () => {
  it("builds helpdesk periods using the last day of a leap month and maps all services", () => {
    expect(Object.fromEntries(reportParams(filters))).toEqual({
      periode_awal: "2024-02-01",
      periode_akhir: "2024-02-29",
      jenis_layanan: "semua",
    });
    expect(
      reportParams({ ...filters, service: "tik", startDate: "", endDate: "" }).toString(),
    ).toBe("jenis_layanan=tik");
  });
  it("builds module-specific filters without inventory dates", () => {
    const selected = { ...filters, classification: "7", status: "Rusak", location: "3" };
    expect(Object.fromEntries(reportParams({ ...selected, module: "inventaris" }))).toEqual({
      classification_id: "7",
      status: "Rusak",
      location_id: "3",
    });
    expect(reportParams({ ...selected, module: "maintenance" }).get("klasifikasi")).toBe("7");
    expect(reportParams({ ...selected, module: "desain-grafis" }).has("klasifikasi")).toBe(false);
  });
  it("fetches authenticated data and forwards the abort signal", async () => {
    const data = { summary: { jumlah_tiket_masuk: 2 }, charts: {} };
    mockFetch.mockResolvedValue(new Response(JSON.stringify({ data })));
    const signal = new AbortController().signal;
    expect(await getReport(filters, signal)).toEqual(data);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reports/helpdesk?"),
      expect.objectContaining({
        signal,
        credentials: "include",
        headers: { Accept: "application/json", Authorization: "Bearer token" },
      }),
    );
  });
  it("rejects HTTP errors, network errors and invalid data", async () => {
    mockFetch
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { summary: {} } })))
      .mockRejectedValueOnce(new Error("offline"));
    await expect(getReport(filters)).rejects.toThrow("Gagal memuat laporan (HTTP 500)");
    await expect(getReport(filters)).rejects.toThrow("Format laporan dari server tidak valid");
    await expect(getReport(filters)).rejects.toThrow("offline");
  });
  it("downloads the requested format and releases the object URL", async () => {
    vi.useFakeTimers();
    mockFetch.mockResolvedValue(new Response("file"));
    const create = vi.fn(() => "blob:report");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
      expect(this.download).toBe("laporan-helpdesk.xlsx");
    });
    await downloadReport(filters, "xlsx");
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/export?"),
      expect.objectContaining({ headers: { Accept: "*/*", Authorization: "Bearer token" } }),
    );
    expect(click).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledWith("blob:report");
    vi.unstubAllGlobals();
  });
  it("reports download HTTP failures", async () => {
    mockFetch.mockResolvedValue(new Response(null, { status: 403 }));
    await expect(downloadReport(filters, "pdf")).rejects.toThrow(
      "Gagal mengunduh laporan (HTTP 403)",
    );
  });
});

describe("other report service", () => {
  it("filters inventory by classification, status and location", () => {
    const all = getInventoryAssets({ ...filters, module: "inventaris" });
    const first = all[0];
    const selected = getInventoryAssets({
      ...filters,
      module: "inventaris",
      classification: first.classification,
      status: first.status,
      location: first.location,
    });
    expect(selected.length).toBeGreaterThan(0);
    expect(
      selected.every(
        (x) =>
          x.classification === first.classification &&
          x.status === first.status &&
          x.location === first.location,
      ),
    ).toBe(true);
    expect(getInventoryAssets({ ...filters, classification: "missing" })).toEqual([]);
  });
  it("filters work items inclusively by month and maintenance classification", () => {
    const selected = getWorkItems(maintenanceItems, {
      ...filters,
      module: "maintenance",
      startDate: "2028-02",
      endDate: "2028-02",
      classification: maintenanceItems[3].classification,
    });
    expect(selected.length).toBeGreaterThan(0);
    expect(
      selected.every(
        (x) => x.month === "2028-02" && x.classification === maintenanceItems[3].classification,
      ),
    ).toBe(true);
    expect(
      getWorkItems(maintenanceItems, {
        ...filters,
        module: "desain-grafis",
        startDate: "2028-02",
        endDate: "2028-02",
        classification: "missing",
      }),
    ).toHaveLength(4);
  });
  it("exports the appropriate rows and returns none for helpdesk", () => {
    expect(getOtherReportRows(filters)).toEqual([]);
    expect(getOtherReportRows({ ...filters, module: "inventaris" })[0]).toHaveProperty("Lokasi");
    for (const module of ["maintenance", "desain-grafis"] as const) {
      expect(
        getOtherReportRows({ ...filters, module, startDate: "2028-01", endDate: "2028-01" })[0],
      ).toHaveProperty("Durasi");
    }
  });
});
