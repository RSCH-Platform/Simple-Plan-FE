import { apiFetch } from "@/lib/apiFetch";
import { getToken } from "@/features/auth-login/services/authStorage";
import type { ReportFilters, ReportModule } from "../types/report.types";
import { isValidMonth, normalizeMonthlyData, type MonthlyChartItem } from "../utils/chartUtils";

export const reportTabs = [
  { label: "Helpdesk", value: "helpdesk" },
  { label: "Inventaris", value: "inventaris" },
  { label: "Maintenance", value: "maintenance" },
  { label: "Desain Grafis", value: "desain-grafis" },
] as const;
export const serviceOptions = [
  { label: "Semua", value: "all" },
  { label: "Sarpras", value: "sarpras" },
  { label: "TIK", value: "tik" },
];
const paths: Record<ReportModule, string> = {
  helpdesk: "helpdesk",
  inventaris: "inventory",
  maintenance: "maintenance",
  "desain-grafis": "design-graphic",
};
export type ReportData = { summary: Record<string, number>; charts: Record<string, unknown> };

export function reportParams(filters: ReportFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (filters.module !== "inventaris") {
    const { startDate, endDate } = filters;
    if ((startDate && !isValidMonth(startDate)) || (endDate && !isValidMonth(endDate))) {
      throw new Error("Format periode harus YYYY-MM.");
    }
    if (startDate && endDate && startDate > endDate)
      throw new Error("Periode awal tidak boleh melebihi periode akhir.");
    if (startDate) p.set("periode_awal", `${startDate}-01`);
    if (endDate) {
      const [year, month] = endDate.split("-").map(Number);
      const lastDay = new Date(year, month, 0).getDate();
      p.set("periode_akhir", `${endDate}-${lastDay}`);
    }
  }
  if (filters.module === "helpdesk")
    p.set("jenis_layanan", filters.service === "all" ? "semua" : filters.service);
  if (filters.classification !== "all" && filters.module === "inventaris")
    p.set("classification_id", filters.classification);
  if (filters.classification !== "all" && filters.module === "maintenance")
    p.set("klasifikasi", filters.classification);
  if (filters.module === "inventaris") {
    if (filters.status !== "all") p.set("status", filters.status);
    if (filters.location !== "all") p.set("location_id", filters.location);
  }
  return p;
}

async function request(filters: ReportFilters, format?: "pdf" | "xlsx", signal?: AbortSignal) {
  const params = reportParams(filters);
  if (format) params.set("format", format);
  const token = getToken();
  const response = await apiFetch(
    `/api/v1/reports/${paths[filters.module]}${format ? "/export" : ""}?${params}`,
    {
      credentials: "include",
      signal,
      headers: {
        Accept: format ? "*/*" : "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!response.ok)
    throw new Error(`Gagal ${format ? "mengunduh" : "memuat"} laporan (HTTP ${response.status}).`);
  return response;
}

function normalizeMonthlyResponse(value: unknown, filters: ReportFilters) {
  let items: MonthlyChartItem[];
  if (Array.isArray(value)) {
    items = value.map((item) => ({ label: String(item.bulan), count: Number(item.jumlah) }));
  } else if (value && typeof value === "object") {
    items = Object.entries(value).map(([label, count]) => ({ label, count: Number(count) }));
  } else {
    throw new Error("Format data grafik bulanan tidak valid.");
  }
  return normalizeMonthlyData(items, filters.startDate, filters.endDate).map(
    ({ label, count }) => ({ bulan: label, jumlah: count }),
  );
}

export async function getReport(filters: ReportFilters, signal?: AbortSignal): Promise<ReportData> {
  const response = await request(filters, undefined, signal);
  const result = (await response.json()) as { data: ReportData };
  if (!result.data?.summary || !result.data?.charts)
    throw new Error("Format laporan dari server tidak valid.");
  const charts = { ...result.data.charts };
  const key =
    filters.module === "maintenance"
      ? "per_bulan"
      : filters.module === "desain-grafis"
        ? "request_per_bulan"
        : undefined;
  if (key && charts[key] != null) {
    charts[key] = normalizeMonthlyResponse(charts[key], filters);
  }
  return { ...result.data, charts };
}

export async function downloadReport(filters: ReportFilters, format: "pdf" | "xlsx") {
  const response = await request(filters, format);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-${paths[filters.module]}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
