import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "@/features/auth-login/context/AuthContext";

import { REPORT_ROLES, DESIGN_REPORT_ROLES } from "@/types/auth";

import ReportFilters from "../components/ReportFilters";

import {
  CategoryChart,
  ChartCard,
  DonutChart,
  MonthlyChart,
  NoData,
} from "../components/ReportCharts";

import {
  InventoryDashboard,
  MaintenanceDashboard,
  DesignDashboard,
} from "../components/OtherReportDashboard";

import { downloadReport, getReport, reportTabs, type ReportData } from "../services/report.service";

import type {
  ReportFilters as Filters,
  ReportModule,
  ReportSummary,
  TicketStatus,
} from "../types/report.types";

// =====================================
// INITIAL FILTERS
// =====================================

const now = new Date();

const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

const month = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const initialFilters: Filters = {
  startDate: month(start),
  endDate: month(now),
  service: "all",
  module: "helpdesk",

  classification: "all",
  status: "all",
  location: "all",
};

// =====================================
// METRIC CARD
// =====================================

interface MetricCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  className?: string;
}

function MetricCard({ label, value, suffix, className = "" }: MetricCardProps) {
  return (
    <article
      className={`
        flex min-w-0 flex-col justify-between
        rounded-xl bg-white
        px-4 py-3 shadow-sm
        dark:bg-slate-900
        md:py-4
        ${className}
      `}
    >
      <p
        className="
          text-xs leading-4
          text-slate-500
          dark:text-slate-400
          md:min-h-8
        "
      >
        {label}
      </p>

      <p
        className="
          mt-1 text-xl font-semibold
          tracking-tight text-slate-800
          dark:text-slate-50
          md:mt-2 md:text-2xl
        "
      >
        {value}

        {suffix && (
          <span
            className="
              ml-1 text-xs font-normal
              text-slate-500
              dark:text-slate-400
            "
          >
            {suffix}
          </span>
        )}
      </p>
    </article>
  );
}

// =====================================
// HELPDESK SUMMARY
// =====================================

function helpdeskSummary(data: ReportData | null): ReportSummary {
  const summary = data?.summary ?? {};
  const charts = data?.charts ?? {};

  const statusKeys: [string, TicketStatus, string][] = [
    ["baru", "Baru", "#D0D1D3"],
    ["diklasifikasi", "Diklasisfikasikan", "#F59E0B"],
    ["diproses", "Diproses", "#0D47A1"],
    ["eskalasi", "Eskalasi", "#C2410C"],
    ["terselesaikan", "Terselesaikan", "#10B981"],
    ["ditutup", "Selesai", "#747782"],
    ["ditolak", "Ditolak", "#DC2626"],
  ];

  const statuses = (charts.status_tiket ?? {}) as Record<string, number>;

  const sla = (charts.sla ?? {}) as Record<string, number>;

  const categories = (charts.tiket_per_kategori ?? {}) as Record<
    string,
    {
      kategori: string;
      jumlah: number;
    }[]
  >;

  return {
    total: summary.jumlah_tiket_masuk ?? 0,

    resolved: summary.jumlah_tiket_selesai ?? 0,

    rejected: summary.jumlah_tiket_ditolak ?? 0,

    averageResolutionHours: summary.rata_rata_waktu_penyelesaian ?? 0,

    slaPercent: summary.persentase_sla_tercapai ?? 0,

    slaMet: sla.tercapai ?? 0,

    slaLate: sla.terlambat ?? 0,

    monthly: (
      (charts.tiket_per_bulan ?? []) as {
        bulan: string;
        jumlah: number;
      }[]
    ).map((item) => ({
      label: item.bulan,
      count: item.jumlah,
    })),

    statuses: statusKeys.map(([key, label, color]) => ({
      label,
      color,
      count: statuses[key] ?? 0,
    })),

    categories: ["sarpras", "tik"].map((key) => ({
      group: `Kategori ${key === "tik" ? "TIK" : "Sarpras"}`,

      items: (categories[key] ?? []).map((item) => ({
        label: item.kategori,
        count: item.jumlah,
      })),
    })),
  };
}

// =====================================
// MAIN REPORT PAGE - ROLE BASED ACCESS
// =====================================

export default function ReportPage() {
  const { user } = useAuth();

  const canAccessReport = REPORT_ROLES.some((role) => role === user?.role);

  const canAccessDesignReport = DESIGN_REPORT_ROLES.some((role) => role === user?.role);

  // =====================================
  // PROTECT PAGE
  // =====================================

  if (!canAccessReport) {
    return <Navigate to="/unauthorized" replace />;
  }

  const isSarprasCoordinator = user?.role === "koordinator-sarpras";

  return (
    <ReportPageContent
      key={String(user?.role)}
      canAccessDesignReport={canAccessDesignReport}
      isSarprasCoordinator={isSarprasCoordinator}
    />
  );
}

// =====================================
// REPORT PAGE CONTENT PROPS
// =====================================

interface ReportPageContentProps {
  canAccessDesignReport: boolean;
  isSarprasCoordinator: boolean;
}

// =====================================
// REPORT PAGE CONTENT
// =====================================

function ReportPageContent({
  canAccessDesignReport,
  isSarprasCoordinator,
}: ReportPageContentProps) {
  // =====================================
  // ROLE BASED MODULE ACCESS
  // =====================================

  const visibleTabs = reportTabs.filter((tab) => {
    if (tab.value === "desain-grafis") {
      return canAccessDesignReport;
    }

    return true;
  });

  function canAccessModule(module: ReportModule): boolean {
    return visibleTabs.some((tab) => tab.value === module);
  }

  // =====================================
  // STATES
  // =====================================

  const roleInitialFilters: Filters = {
    ...initialFilters,
    service: isSarprasCoordinator ? "sarpras" : "all",
  };

  const [draft, setDraft] = useState<Filters>(roleInitialFilters);

  const [applied, setApplied] = useState<Filters>(roleInitialFilters);

  const [error, setError] = useState("");

  const [showAllCategories, setShowAllCategories] = useState(false);

  const [data, setData] = useState<ReportData | null>(null);

  const [loading, setLoading] = useState(true);

  const canAccessAppliedModule = canAccessModule(applied.module);

  // =====================================
  // GET REPORT DATA
  // =====================================

  useEffect(() => {
    if (!canAccessAppliedModule) {
      return;
    }

    const controller = new AbortController();

    getReport(applied, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [applied, canAccessAppliedModule]);

  // =====================================
  // REPORT SUMMARY
  // =====================================

  const summary = helpdeskSummary(data);

  const totalKey = {
    helpdesk: "jumlah_tiket_masuk",
    inventaris: "total_aset",
    maintenance: "jumlah_jadwal",
    "desain-grafis": "jumlah_request_masuk",
  }[applied.module];

  const hasData = canAccessAppliedModule && !!data && (data.summary[totalKey] ?? 0) > 0;

  // =====================================
  // FORMAT NUMBER
  // =====================================

  const formatNumber = (value: number, digits = 0) =>
    value.toLocaleString("id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  // =====================================
  // VALIDATE PERIOD
  // =====================================

  const isInvalidPeriod = Boolean(
    draft.module !== "inventaris" &&
    draft.startDate &&
    draft.endDate &&
    draft.startDate > draft.endDate,
  );

  // =====================================
  // APPLY FILTER
  // =====================================

  function handleApply() {
    if (!canAccessModule(draft.module)) {
      setError("Anda tidak memiliki akses ke laporan ini.");

      return;
    }

    if (isInvalidPeriod) {
      setError("Periode akhir tidak boleh lebih awal dari periode awal.");

      return;
    }

    if (
      (draft.module === "helpdesk" || draft.module === "desain-grafis") &&
      (!draft.startDate || !draft.endDate)
    ) {
      setError("Periode awal dan akhir wajib diisi.");

      return;
    }

    setError("");
    setLoading(true);
    setData(null);
    setApplied({
      ...draft,
      service: isSarprasCoordinator ? "sarpras" : draft.service,
    });
    setShowAllCategories(false);
  }

  // =====================================
  // CHANGE TAB
  // =====================================

  function handleTabChange(module: ReportModule) {
    if (!canAccessModule(module)) {
      setError("Anda tidak memiliki akses ke laporan ini.");

      return;
    }

    setError("");

    const nextFilters: Filters = {
      ...applied,

      module,

      service: isSarprasCoordinator ? "sarpras" : applied.service,

      startDate: applied.startDate || initialFilters.startDate,

      endDate: applied.endDate || initialFilters.endDate,

      classification: "all",
      status: "all",
      location: "all",
    };

    setDraft(nextFilters);
    setLoading(true);
    setData(null);
    setApplied(nextFilters);
    setShowAllCategories(false);
  }

  // =====================================
  // DOWNLOAD REPORT
  // =====================================

  async function handleDownload(format: "pdf" | "excel") {
    if (!canAccessModule(applied.module)) {
      setError("Anda tidak memiliki akses untuk mengunduh laporan ini.");

      return;
    }

    try {
      await downloadReport(applied, format === "excel" ? "xlsx" : "pdf");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh laporan.");
    }
  }

  // =====================================
  // HELPDESK CATEGORY ITEMS
  // =====================================

  const categoryGroups = showAllCategories
    ? summary.categories
    : summary.categories.map((group) => ({
        ...group,

        items: group.items.slice(0, group.group === "Kategori TIK" ? 5 : 3),
      }));

  const hasMoreCategories = summary.categories.some(
    (group) => group.items.length > (group.group === "Kategori TIK" ? 5 : 3),
  );

  // =====================================
  // SHOW MORE
  // =====================================

  function handleToggleCategories() {
    setShowAllCategories((current) => !current);
  }

  // =====================================
  // RENDER
  // =====================================

  return (
    <main
      className="
        min-h-screen min-w-0
        bg-[#f5f7fc]
        px-4 pt-4 pb-24
        dark:bg-slate-950
        sm:px-6
        lg:py-5
      "
    >
      <div
        className="
          mx-auto min-w-0
          max-w-7xl space-y-4
        "
      >
        {/* ========================== */}
        {/* TABS - ROLE BASED */}
        {/* ========================== */}

        <nav
          aria-label="Kategori laporan"
          className="
            flex min-w-0 items-center
            gap-2 overflow-x-auto pb-1
            scrollbar-none
            [&::-webkit-scrollbar]:hidden

            lg:gap-6 lg:rounded-none
            lg:border-b lg:border-slate-200
            lg:pb-0
            dark:lg:border-slate-800
          "
        >
          {visibleTabs.map((tab) => {
            const isActive = applied.module === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={(event) => {
                  handleTabChange(tab.value);

                  event.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
                aria-current={isActive ? "page" : undefined}
                className={`
                  shrink-0 whitespace-nowrap
                  rounded-full px-4 py-2.5
                  text-xs font-medium
                  transition-colors

                  lg:rounded-none
                  lg:border-b-2
                  lg:bg-transparent
                  lg:px-0 lg:pb-3
                  lg:pt-0 lg:text-sm

                  ${
                    isActive
                      ? `
                        bg-[#063574]
                        text-white

                        lg:border-[#0b4ca5]
                        lg:font-semibold
                        lg:text-[#0b4ca5]
                        dark:lg:text-blue-400
                      `
                      : `
                        bg-[#e7eefb]
                        text-slate-700
                        hover:bg-blue-100

                        dark:bg-slate-800
                        dark:text-slate-300

                        lg:border-transparent
                        lg:text-slate-400
                        lg:hover:bg-transparent
                        dark:lg:bg-transparent
                      `
                  }
                `}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* ========================== */}
        {/* FILTERS */}
        {/* ========================== */}

        {canAccessAppliedModule && (
          <ReportFilters
            value={draft}
            onChange={(next) => {
              if (!canAccessModule(next.module)) {
                return;
              }

              setDraft(next);
              setError("");
            }}
            onApply={handleApply}
            onDownload={handleDownload}
            hasData={hasData}
            error={error}
          />
        )}

        {/* ========================== */}
        {/* LOADING */}
        {/* ========================== */}

        {loading && (
          <p
            className="
              py-3 text-center
              text-sm text-slate-500
              dark:text-slate-400
            "
          >
            Memuat laporan...
          </p>
        )}

        {/* ========================== */}
        {/* HELPDESK DASHBOARD */}
        {/* ========================== */}

        {data && canAccessAppliedModule && applied.module === "helpdesk" && (
          <>
            {/* SUMMARY CARDS */}

            <div
              className="
                  grid grid-cols-2
                  gap-2.5

                  md:grid-cols-3
                  md:gap-3
                  xl:grid-cols-5
                "
            >
              <MetricCard label="Tiket Masuk" value={formatNumber(summary.total)} />

              <MetricCard label="Tiket Selesai" value={formatNumber(summary.resolved)} />

              <MetricCard label="Tiket Ditolak" value={formatNumber(summary.rejected)} />

              <MetricCard
                label="Rata-rata Waktu Penyelesaian"
                value={formatNumber(summary.averageResolutionHours, 1)}
                suffix="jam"
              />

              <MetricCard
                label="SLA Tercapai"
                value={formatNumber(summary.slaPercent, 2)}
                suffix="%"
                className="
                    col-span-2
                    md:col-span-1
                  "
              />
            </div>

            {/* MONTHLY CHART */}

            <ChartCard title="Jumlah Tiket per Bulan">
              {hasData ? <MonthlyChart data={summary.monthly} /> : <NoData className="min-h-52" />}
            </ChartCard>

            {/* STATUS & SLA */}

            <div
              className="
                  grid min-w-0 gap-4
                  lg:grid-cols-2
                "
            >
              {/* STATUS TIKET */}

              <ChartCard title="Status Tiket">
                {hasData ? (
                  <DonutChart
                    total={summary.total}
                    centerLabel="Tiket"
                    segments={summary.statuses}
                  />
                ) : (
                  <NoData />
                )}
              </ChartCard>

              {/* KETERCAPAIAN SLA */}

              <ChartCard title="Ketercapaian SLA">
                {hasData ? (
                  <DonutChart
                    total={summary.slaMet + summary.slaLate}
                    centerLabel="Tiket"
                    segments={[
                      {
                        label: "Tercapai",
                        count: summary.slaMet,
                        color: "#063f93",
                      },
                      {
                        label: "Terlambat",
                        count: summary.slaLate,
                        color: "#27a7e8",
                      },
                    ]}
                  />
                ) : (
                  <NoData />
                )}
              </ChartCard>
            </div>

            {/* CATEGORY CHART */}

            <ChartCard title="Tiket per Kategori">
              {hasData ? (
                <>
                  <CategoryChart groups={categoryGroups} />

                  {hasMoreCategories && (
                    <button
                      type="button"
                      className="
                          mt-4 flex w-full
                          items-center
                          justify-center
                          gap-1 rounded-md
                          border
                          border-slate-200
                          py-2.5 text-xs
                          text-slate-500
                          hover:bg-slate-50

                          dark:border-slate-700
                          dark:hover:bg-slate-800
                        "
                      onClick={handleToggleCategories}
                      aria-expanded={showAllCategories}
                    >
                      {showAllCategories ? "Show less" : "Show more"}

                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`
                            transition-transform
                            ${showAllCategories ? "rotate-180" : ""}
                          `}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  )}
                </>
              ) : (
                <NoData className="min-h-60" />
              )}
            </ChartCard>
          </>
        )}

        {/* ========================== */}
        {/* INVENTORY DASHBOARD */}
        {/* ========================== */}

        {data && canAccessAppliedModule && applied.module === "inventaris" && (
          <InventoryDashboard
            data={data}
            showAll={showAllCategories}
            onToggle={handleToggleCategories}
          />
        )}

        {/* ========================== */}
        {/* MAINTENANCE DASHBOARD */}
        {/* ========================== */}

        {data && canAccessAppliedModule && applied.module === "maintenance" && (
          <MaintenanceDashboard
            data={data}
            showAll={showAllCategories}
            onToggle={handleToggleCategories}
          />
        )}

        {/* ========================== */}
        {/* DESIGN DASHBOARD */}
        {/* ========================== */}

        {data &&
          canAccessAppliedModule &&
          canAccessDesignReport &&
          applied.module === "desain-grafis" && (
            <DesignDashboard
              data={data}
              showAll={showAllCategories}
              onToggle={handleToggleCategories}
            />
          )}
      </div>
    </main>
  );
}
