import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadReport, getReport, reportParams } from "../../services/report.service";
import type { ReportFilters } from "../../types/report.types";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/apiFetch", () => ({ apiFetch: mocks.fetch }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: mocks.token }));
const base: ReportFilters = {
  module: "helpdesk",
  startDate: "2024-02",
  endDate: "2024-02",
  service: "all",
  classification: "all",
  status: "all",
  location: "all",
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.token.mockReturnValue("fiction-token");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("report service", () => {
  it("constructs leap-year date and service parameters", () =>
    expect(reportParams(base).toString()).toBe(
      "periode_awal=2024-02-01&periode_akhir=2024-02-29&jenis_layanan=semua",
    ));
  it("constructs inventory filters without dates and encodes identifiers", () =>
    expect(
      reportParams({
        ...base,
        module: "inventaris",
        classification: "room & 1",
        status: "Rusak",
        location: "3",
      }).toString(),
    ).toBe("classification_id=room+%26+1&status=Rusak&location_id=3"));
  it("constructs maintenance classification and rejects invalid periods", () => {
    expect(
      reportParams({ ...base, module: "maintenance", classification: "tik" }).get("klasifikasi"),
    ).toBe("tik");
    expect(() => reportParams({ ...base, startDate: "2024-13" })).toThrow("Format periode");
    expect(() => reportParams({ ...base, startDate: "2024-03" })).toThrow("Periode awal");
  });
  it("fetches authenticated reports and forwards the abort signal", async () => {
    const data = { summary: { jumlah_tiket_masuk: 3 }, charts: {} };
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => ({ data }) });
    const controller = new AbortController();
    expect(await getReport(base, controller.signal)).toEqual(data);
    expect(mocks.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reports/helpdesk?"),
      expect.objectContaining({
        credentials: "include",
        signal: controller.signal,
        headers: { Accept: "application/json", Authorization: "Bearer fiction-token" },
      }),
    );
  });
  it.each(["maintenance", "desain-grafis"] as const)(
    "normalizes %s monthly data and fills gaps",
    async (module) => {
      const key = module === "maintenance" ? "per_bulan" : "request_per_bulan";
      mocks.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          data: { summary: {}, charts: { [key]: [{ bulan: "Jan", jumlah: 4 }] } },
        }),
      });
      const result = await getReport({ ...base, module, startDate: "2024-01", endDate: "2024-02" });
      expect(result.charts[key]).toEqual([
        { bulan: "2024-01", jumlah: 4 },
        { bulan: "2024-02", jumlah: 0 },
      ]);
    },
  );
  it("rejects HTTP errors, malformed responses and network failures", async () => {
    mocks.fetch
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockRejectedValueOnce(new Error("offline"));
    await expect(getReport(base)).rejects.toThrow("HTTP 500");
    await expect(getReport(base)).rejects.toThrow("Format laporan");
    await expect(getReport(base)).rejects.toThrow("offline");
  });
  it("downloads an Excel blob with the expected file name and releases its URL", async () => {
    vi.useFakeTimers();
    const blob = new Blob(["fiction"]);
    mocks.fetch.mockResolvedValue({ ok: true, blob: async () => blob });
    vi.stubGlobal(
      "URL",
      class extends URL {
        static createObjectURL = vi.fn(() => "blob:fiction");
        static revokeObjectURL = vi.fn();
      },
    );
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await downloadReport(base, "xlsx");
    expect(mocks.fetch.mock.calls[0][0]).toContain("/api/v1/reports/helpdesk/export?");
    expect(mocks.fetch.mock.calls[0][0]).toContain("format=xlsx");
    expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe("laporan-helpdesk.xlsx");
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:fiction");
  });
});
