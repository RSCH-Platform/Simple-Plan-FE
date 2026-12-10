import type { ReactNode } from "react";

import { ChartCard, DonutChart, MonthlyChart, NoData, ChartTooltip } from "./ReportCharts";

import { useChartTooltip } from "../hooks/useChartTooltip";

import { calculatePercentage, formatChartNumber } from "../utils/chartUtils";

import { assetColors, designStatusColors } from "../services/otherReport.service";

import type { ReportData } from "../services/report.service";

// =====================================
// CHART ITEM HELPER
// =====================================

interface ChartItem {
  label: string;
  count: number;
}

function chartItems(value: unknown, key: string): ChartItem[] {
  if (Array.isArray(value)) {
    return value.map((item: Record<string, string | number>) => ({
      label: String(item[key]),
      count: Number(item.jumlah),
    }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).map(([label, count]) => ({
      label,
      count: Number(count),
    }));
  }

  return [];
}

// =====================================
// CONSTANTS
// =====================================

const BLUE = "#06469b";
const HOVER_BLUE = "#38a6ed";

// =====================================
// STAT CARD
// =====================================

interface StatCardProps {
  label: string;
  value: number | string;
  suffix?: string;
  className?: string;
}

function StatCard({ label, value, suffix, className = "" }: StatCardProps) {
  return (
    <article
      className={`
        min-w-0 flex-col
        justify-between

        rounded-xl bg-white
        px-4 py-3 shadow-sm

        dark:bg-slate-900

        md:py-4

        ${className || "flex"}
      `}
    >
      <p
        className="
          text-xs leading-4
          text-slate-500

          dark:text-slate-400

          md:min-h-7
        "
      >
        {label}
      </p>

      <p
        className="
          mt-1 text-xl
          font-semibold tracking-tight

          text-slate-800
          dark:text-white

          md:text-2xl
        "
      >
        {value}

        {suffix && (
          <span
            className="
              ml-1 text-xs
              font-normal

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
// STAT GRID
// =====================================

interface StatGridProps {
  children: ReactNode;
  columns: 3 | 4;
}

function StatGrid({ children, columns }: StatGridProps) {
  return (
    <div
      className={`
        grid min-w-0
        grid-cols-2 gap-2.5

        md:gap-3

        ${columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}
      `}
    >
      {children}
    </div>
  );
}

// =====================================
// HORIZONTAL CHART
// =====================================

interface HorizontalChartProps {
  items: ChartItem[];
  showAll: boolean;
  onToggle: () => void;
  countLabel?: string;
  subtitle?: string;
}

function HorizontalChart({
  items,
  showAll,
  onToggle,
  countLabel = "Jumlah",
  subtitle,
}: HorizontalChartProps) {
  const { tooltip, activeKey, bind, hide } = useChartTooltip();

  // =====================================
  // CALCULATE FULL DATA
  // =====================================

  const max = Math.max(1, ...items.map((item) => item.count));

  const total = items.reduce((sum, item) => sum + item.count, 0);

  const visible = showAll ? items : items.slice(0, 6);

  if (items.length === 0) {
    return <NoData />;
  }

  return (
    <div className="min-w-0">
      <div
        className="
          space-y-2.5
          lg:space-y-3
        "
      >
        {visible.map((item, index) => {
          const key = `horizontal-${item.label}-${index}`;

          const active = activeKey === key;

          return (
            <div
              key={key}
              {...bind(key, {
                title: item.label,

                subtitle,

                count: item.count,

                countLabel,

                percentage: calculatePercentage(item.count, total),

                color: BLUE,
              })}
              className="
                grid min-w-0

                grid-cols-[minmax(0,1fr)_auto]

                cursor-pointer
                items-center

                gap-x-2 gap-y-1

                rounded-sm

                focus-visible:outline-2
                focus-visible:outline-blue-400

                lg:grid-cols-[minmax(75px,1fr)_minmax(0,4fr)_28px]
                lg:gap-3
              "
            >
              {/* ========================== */}
              {/* LABEL */}
              {/* ========================== */}

              <span
                className={`
                  col-span-2
                  min-w-0 wrap-break-word

                  text-xs leading-4

                  transition-colors
                  duration-200

                  lg:col-span-1
                  lg:truncate

                  ${
                    active
                      ? "font-medium text-[#0b4ca5] dark:text-blue-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                `}
              >
                {item.label}
              </span>

              {/* ========================== */}
              {/* BAR */}
              {/* ========================== */}

              <div
                className="
                  h-2.5 overflow-hidden
                  rounded-full

                  bg-slate-100
                  dark:bg-slate-800
                "
              >
                <div
                  className="
                    report-category-bar

                    h-full rounded-full

                    transition-[width,background-color]
                    duration-200
                  "
                  style={{
                    backgroundColor: active ? HOVER_BLUE : BLUE,

                    width: `${(Math.max(0, item.count) / max) * 100}%`,

                    animationDelay: `${Math.min(index, 12) * 70}ms`,
                  }}
                />
              </div>

              {/* ========================== */}
              {/* COUNT */}
              {/* ========================== */}

              <span
                className={`
                  min-w-5 text-right
                  text-xs tabular-nums

                  transition-colors
                  duration-200

                  ${
                    active
                      ? "font-semibold text-[#0b4ca5] dark:text-blue-400"
                      : "text-slate-700 dark:text-slate-200"
                  }
                `}
              >
                {formatChartNumber(item.count)}
              </span>
            </div>
          );
        })}
      </div>

      {/* ========================== */}
      {/* SHOW MORE / SHOW LESS */}
      {/* ========================== */}

      {items.length > 6 && (
        <button
          type="button"
          onClick={() => {
            hide();
            onToggle();
          }}
          aria-expanded={showAll}
          className="
            mt-4 flex w-full

            items-center justify-center
            gap-1 rounded-md

            border border-slate-200

            py-2.5 text-xs
            text-slate-500

            transition-colors
            duration-200

            hover:bg-slate-50

            dark:border-slate-700
            dark:hover:bg-slate-800
          "
        >
          {showAll ? "Tampilkan lebih sedikit" : "Tampilkan lebih banyak"}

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

              ${showAll ? "rotate-180" : ""}
            `}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}

      {/* FLOATING TOOLTIP */}

      <ChartTooltip tooltip={tooltip} />
    </div>
  );
}

// =====================================
// CONDITION CHART
// =====================================

interface ConditionChartProps {
  items: ChartItem[];
}

function ConditionChart({ items }: ConditionChartProps) {
  const { tooltip, activeKey, bind } = useChartTooltip();

  const max = Math.max(1, ...items.map((item) => item.count));

  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (items.length === 0) {
    return <NoData />;
  }

  return (
    <div className="min-w-0">
      <div
        className="
          flex h-52 min-w-0
          items-end justify-around

          gap-4

          md:h-60
        "
      >
        {items.map((item, index) => {
          const key = `condition-${item.label}-${index}`;

          const active = activeKey === key;

          return (
            <div
              key={key}
              {...bind(key, {
                title: item.label,

                subtitle: "Kondisi aset",

                count: item.count,

                countLabel: "Jumlah aset",

                percentage: calculatePercentage(item.count, total),

                color: BLUE,
              })}
              className="
                flex h-full min-w-0
                flex-1 flex-col

                cursor-pointer
                rounded-sm

                focus-visible:outline-2
                focus-visible:outline-blue-400
              "
            >
              {/* ========================== */}
              {/* BAR CONTAINER */}
              {/* ========================== */}

              <div
                className="
                  relative flex
                  min-h-0 flex-1

                  items-end justify-center

                  border-b
                  border-slate-100

                  pt-6

                  dark:border-slate-800
                "
              >
                {/* ========================== */}
                {/* BAR WRAPPER */}
                {/* ========================== */}

                <div
                  className={`
                    relative w-full
                    max-w-14

                    transition-transform
                    duration-200

                    md:max-w-16

                    ${active ? "scale-x-110" : "scale-x-100"}
                  `}
                  style={{
                    height: `${(Math.max(0, item.count) / max) * 100}%`,

                    minHeight: item.count > 0 ? 3 : 0,
                  }}
                >
                  {/* ========================== */}
                  {/* COUNT */}
                  {/* ========================== */}

                  <span
                    className={`
                      report-chart-fade

                      absolute -top-5
                      left-1/2
                      -translate-x-1/2

                      whitespace-nowrap

                      text-xs
                      tabular-nums

                      ${
                        active
                          ? "font-semibold text-[#0b4ca5] dark:text-blue-400"
                          : "text-slate-600 dark:text-slate-300"
                      }
                    `}
                  >
                    {formatChartNumber(item.count)}
                  </span>

                  {/* ========================== */}
                  {/* ANIMATED BAR */}
                  {/* ========================== */}

                  <div
                    className="
                      report-chart-bar

                      h-full w-full
                      rounded-t-lg

                      transition-colors
                      duration-200
                    "
                    style={{
                      backgroundColor: active ? HOVER_BLUE : BLUE,

                      animationDelay: `${Math.min(index, 12) * 70}ms`,
                    }}
                  />
                </div>
              </div>

              {/* ========================== */}
              {/* LABEL */}
              {/* ========================== */}

              <span
                className={`
                  mt-2 h-8

                  text-center text-[10px]
                  leading-4

                  transition-colors
                  duration-200

                  md:text-xs

                  ${
                    active
                      ? "font-medium text-[#0b4ca5] dark:text-blue-400"
                      : "text-slate-500 dark:text-slate-300"
                  }
                `}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* FLOATING TOOLTIP */}

      <ChartTooltip tooltip={tooltip} />
    </div>
  );
}

// =====================================
// DASHBOARD PROPS
// =====================================

interface DashboardProps {
  data: ReportData;
  showAll: boolean;
  onToggle: () => void;
}

// =====================================
// INVENTORY DASHBOARD
// =====================================

export function InventoryDashboard({ data, showAll, onToggle }: DashboardProps) {
  // =====================================
  // SUMMARY DATA
  // =====================================

  const total = data.summary.total_aset ?? 0;

  const damaged = data.summary.total_rusak ?? 0;

  const borrowed = data.summary.total_dipinjam ?? 0;

  // =====================================
  // CHART DATA
  // =====================================

  const classification = chartItems(data.charts.per_klasifikasi, "klasifikasi");

  const condition = chartItems(data.charts.per_kondisi, "kondisi");

  const locations = chartItems(data.charts.per_lokasi, "lokasi");

  return (
    <>
      {/* ========================== */}
      {/* SUMMARY CARDS */}
      {/* ========================== */}

      <StatGrid columns={3}>
        <StatCard label="Total Aset" value={formatChartNumber(total)} />

        <StatCard label="Aset Rusak" value={formatChartNumber(damaged)} />

        <StatCard
          label="Aset Dipinjam"
          value={formatChartNumber(borrowed)}
          className="
            flex col-span-2
            lg:col-span-1
          "
        />
      </StatGrid>

      {/* ========================== */}
      {/* CLASSIFICATION & CONDITION */}
      {/* ========================== */}

      <div
        className="
          grid min-w-0 gap-4

          lg:grid-cols-2
        "
      >
        {/* ========================== */}
        {/* ASET PER KLASIFIKASI */}
        {/* ========================== */}

        <ChartCard title="Aset per Klasifikasi">
          {total > 0 ? (
            <DonutChart
              total={total}
              centerLabel="Aset"
              segments={classification.map((item) => ({
                ...item,

                color: assetColors[item.label] || BLUE,
              }))}
            />
          ) : (
            <NoData />
          )}
        </ChartCard>

        {/* ========================== */}
        {/* ASET PER KONDISI */}
        {/* ========================== */}

        <ChartCard title="Aset per Kondisi">
          {total > 0 ? <ConditionChart items={condition} /> : <NoData />}
        </ChartCard>
      </div>

      {/* ========================== */}
      {/* ASET PER LOKASI RUANGAN */}
      {/* ========================== */}

      <ChartCard title="Aset per Lokasi Ruangan">
        {total > 0 ? (
          <HorizontalChart
            items={locations}
            showAll={showAll}
            onToggle={onToggle}
            countLabel="Jumlah aset"
            subtitle="Lokasi ruangan"
          />
        ) : (
          <NoData className="min-h-60" />
        )}
      </ChartCard>
    </>
  );
}

// =====================================
// MAINTENANCE DASHBOARD
// =====================================

export function MaintenanceDashboard({ data, showAll, onToggle }: DashboardProps) {
  // =====================================
  // SUMMARY DATA
  // =====================================

  const total = data.summary.jumlah_jadwal ?? 0;

  const completed = data.summary.jadwal_selesai ?? 0;

  const percentage = data.summary.presentase_jadwal_selesai ?? 0;

  // =====================================
  // CHART DATA
  // =====================================

  const conditions = chartItems(data.charts.kondisi_pasca_pemeliharaan, "kondisi");

  const staff = chartItems(data.charts.per_petugas, "petugas");

  // =====================================
  // CONDITION COLORS
  // =====================================

  const conditionColors: Record<string, string> = {
    Baik: "#10b981",
    "Rusak Ringan": "#0b8dca",
    "Rusak Berat": "#f97316",
  };

  return (
    <>
      {/* ========================== */}
      {/* SUMMARY CARDS */}
      {/* ========================== */}

      <StatGrid columns={3}>
        <StatCard label="Jumlah Jadwal" value={formatChartNumber(total)} />

        <StatCard label="Jadwal Selesai" value={formatChartNumber(completed)} />

        <StatCard
          label="Persentase Jadwal Selesai"
          value={percentage.toLocaleString("id-ID", {
            maximumFractionDigits: 2,
          })}
          suffix="%"
          className="
            flex col-span-2
            lg:col-span-1
          "
        />
      </StatGrid>

      {/* ========================== */}
      {/* MONTHLY CHART */}
      {/* ========================== */}

      <ChartCard title="Jadwal Maintenance per Bulan">
        {total > 0 ? (
          <MonthlyChart
            data={chartItems(data.charts.per_bulan, "bulan")}
            countLabel="Jumlah jadwal"
          />
        ) : (
          <NoData className="min-h-52" />
        )}
      </ChartCard>

      {/* ========================== */}
      {/* CONDITION & STAFF */}
      {/* ========================== */}

      <div
        className="
          grid min-w-0 gap-4

          lg:grid-cols-2
        "
      >
        {/* ========================== */}
        {/* KONDISI ALAT */}
        {/* ========================== */}

        <ChartCard title="Kondisi Alat Pasca Pemeliharaan">
          {completed > 0 ? (
            <DonutChart
              total={completed}
              centerLabel="Alat"
              segments={conditions.map((item) => ({
                ...item,

                color: conditionColors[item.label] || BLUE,
              }))}
            />
          ) : (
            <NoData />
          )}
        </ChartCard>

        {/* ========================== */}
        {/* JADWAL SELESAI PER PETUGAS */}
        {/* ========================== */}

        <ChartCard title="Jadwal Selesai per Petugas">
          {completed > 0 ? (
            <HorizontalChart
              items={staff}
              showAll={showAll}
              onToggle={onToggle}
              countLabel="Jadwal selesai"
              subtitle="Petugas maintenance"
            />
          ) : (
            <NoData />
          )}
        </ChartCard>
      </div>
    </>
  );
}

// =====================================
// GRAPHIC DESIGN DASHBOARD
// =====================================

export function DesignDashboard({ data, showAll, onToggle }: DashboardProps) {
  // =====================================
  // SUMMARY DATA
  // =====================================

  const total = data.summary.jumlah_request_masuk ?? 0;

  const completed = data.summary.jumlah_request_selesai ?? 0;

  const rejected = data.summary.jumlah_request_ditolak ?? 0;

  const average = data.summary.rata_rata_waktu_penyelesaian ?? 0;

  // =====================================
  // CHART DATA
  // =====================================

  const statuses = chartItems(data.charts.status_request, "status").map((item) => ({
    ...item,

    label: item.label.replace(/_/g, " ").replace(/\b\w/g, (character) => character.toUpperCase()),
  }));

  const categories = chartItems(data.charts.request_per_jenis_desain, "jenis_desain");

  return (
    <>
      {/* ========================== */}
      {/* SUMMARY CARDS */}
      {/* ========================== */}

      <StatGrid columns={4}>
        <StatCard label="Request Masuk" value={formatChartNumber(total)} />

        <StatCard label="Request Selesai" value={formatChartNumber(completed)} />

        {/* REQUEST DITOLAK - DESKTOP */}

        <StatCard
          label="Request Ditolak"
          value={formatChartNumber(rejected)}
          className="hidden lg:flex"
        />

        <StatCard
          label="Rata-rata Waktu Penyelesaian"
          value={average.toLocaleString("id-ID", {
            maximumFractionDigits: 1,
          })}
          suffix="hari"
          className="
            flex col-span-2
            lg:col-span-1
          "
        />
      </StatGrid>

      {/* ========================== */}
      {/* MONTHLY CHART */}
      {/* ========================== */}

      <ChartCard title="Request per Bulan">
        {total > 0 ? (
          <MonthlyChart
            data={chartItems(data.charts.request_per_bulan, "bulan")}
            countLabel="Jumlah request"
          />
        ) : (
          <NoData className="min-h-52" />
        )}
      </ChartCard>

      {/* ========================== */}
      {/* STATUS & DESIGN TYPE */}
      {/* ========================== */}

      <div
        className="
          grid min-w-0 gap-4
          lg:grid-cols-2
        "
      >
        {/* ========================== */}
        {/* STATUS REQUEST */}
        {/* ========================== */}

        <ChartCard title="Status Request">
          {total > 0 ? (
            <DonutChart
              total={total}
              centerLabel="Request"
              segments={statuses.map((item) => ({
                ...item,

                color: designStatusColors[item.label] || BLUE,
              }))}
            />
          ) : (
            <NoData />
          )}
        </ChartCard>

        {/* ========================== */}
        {/* REQUEST PER JENIS DESAIN */}
        {/* ========================== */}

        <ChartCard title="Request per Jenis Desain">
          {total > 0 ? (
            <HorizontalChart
              items={categories}
              showAll={showAll}
              onToggle={onToggle}
              countLabel="Jumlah request"
              subtitle="Jenis desain"
            />
          ) : (
            <NoData />
          )}
        </ChartCard>
      </div>
    </>
  );
}
