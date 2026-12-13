import { useLayoutEffect, useRef, useState } from "react";

import type { CSSProperties, ReactNode } from "react";

import { createPortal } from "react-dom";

import type { ReportSummary } from "../types/report.types";

import { useChartTooltip } from "../hooks/useChartTooltip";

import type { ChartTooltipData, ChartTooltipState } from "../hooks/useChartTooltip";

import { formatChartNumber, calculatePercentage, formatPercentage } from "../utils/chartUtils";

// =====================================
// CHART ANIMATIONS
// =====================================

const chartAnimations = `
  @keyframes report-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes report-card-enter {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes report-bar-grow {
    from {
      opacity: 0;
      transform: scaleY(0);
    }
    to {
      opacity: 1;
      transform: scaleY(1);
    }
  }

  @keyframes report-category-grow {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  @keyframes report-number-enter {
    from {
      opacity: 0;
      transform: scale(0.75);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes report-legend-enter {
    from {
      opacity: 0;
      transform: translateX(8px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes report-tooltip-enter {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .report-chart-card {
    animation: report-card-enter 0.45s ease-out both;
  }

  .report-chart-fade {
    animation: report-fade-in 0.5s ease-out both;
  }

  .report-chart-bar {
    transform-origin: bottom center;
    animation: report-bar-grow
      0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .report-category-bar {
    transform-origin: left center;
    animation: report-category-grow
      0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .report-donut-number {
    animation: report-number-enter
      0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: 150ms;
  }

  .report-chart-legend {
    animation: report-legend-enter 0.4s ease-out both;
  }

  .report-floating-tooltip {
    animation: report-tooltip-enter 0.15s ease-out both;
  }

  @media (prefers-reduced-motion: reduce) {
    .report-chart-card,
    .report-chart-fade,
    .report-chart-bar,
    .report-category-bar,
    .report-donut-number,
    .report-chart-legend,
    .report-floating-tooltip {
      animation: none !important;
      transition: none !important;
      transform: none !important;
    }
  }
`;

// =====================================
// ANIMATION DELAY
// =====================================

function animationDelay(index: number): CSSProperties {
  return {
    animationDelay: `${Math.min(index, 12) * 70}ms`,
  };
}

// =====================================
// FLOATING TOOLTIP
// =====================================

interface ChartTooltipProps {
  tooltip: ChartTooltipState | null;
}

export function ChartTooltip({ tooltip }: ChartTooltipProps) {
  if (!tooltip || typeof document === "undefined") {
    return null;
  }

  return createPortal(<TooltipContent tooltip={tooltip} />, document.body);
}

// =====================================
// TOOLTIP CONTENT
// =====================================

function TooltipContent({ tooltip }: { tooltip: ChartTooltipState }) {
  const tooltipRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState({
    left: -9999,
    top: -9999,
  });

  // =====================================
  // CALCULATE TOOLTIP POSITION
  // =====================================

  useLayoutEffect(() => {
    const element = tooltipRef.current;

    if (!element) return;

    const rect = element.getBoundingClientRect();

    const gap = 12;
    const padding = 8;

    let left = tooltip.x + gap;
    let top = tooltip.y + gap;

    if (left + rect.width > window.innerWidth - padding) {
      left = tooltip.x - rect.width - gap;
    }

    if (top + rect.height > window.innerHeight - padding) {
      top = tooltip.y - rect.height - gap;
    }

    left = Math.max(padding, Math.min(left, window.innerWidth - rect.width - padding));

    top = Math.max(padding, Math.min(top, window.innerHeight - rect.height - padding));

    setPosition({
      left,
      top,
    });
  }, [tooltip]);

  return (
    <div
      ref={tooltipRef}
      role="tooltip"
      className="
        report-floating-tooltip

        pointer-events-none
        fixed z-9999

        min-w-40
        max-w-[min(280px,calc(100vw-16px))]

        rounded-lg
        border border-slate-200

        bg-white px-3 py-2.5

        text-xs leading-5
        text-slate-700

        shadow-[0_4px_20px_rgba(0,0,0,0.12)]

        dark:border-slate-700
        dark:bg-slate-800
        dark:text-slate-100
      "
      style={{
        left: position.left,
        top: position.top,
      }}
    >
      {/* TOOLTIP TITLE */}

      <div className="flex items-start gap-2">
        {tooltip.color && (
          <span
            className="
              mt-1.5 size-2.5
              shrink-0 rounded-sm
            "
            style={{
              backgroundColor: tooltip.color,
            }}
          />
        )}

        <strong
          className="
            min-w-0 wrap-break-word
            font-semibold
          "
        >
          {tooltip.title}
        </strong>
      </div>

      {/* TOOLTIP SUBTITLE */}

      {tooltip.subtitle && (
        <p
          className="
            mt-0.5 text-[10px]
            text-slate-400
          "
        >
          {tooltip.subtitle}
        </p>
      )}

      {/* TOOLTIP COUNT */}

      <div
        className="
          mt-1.5 flex
          items-center justify-between
          gap-4
        "
      >
        <span
          className="
            text-slate-500
            dark:text-slate-300
          "
        >
          {tooltip.countLabel || "Jumlah"}
        </span>

        <strong className="tabular-nums">{formatChartNumber(tooltip.count)}</strong>
      </div>

      {/* TOOLTIP PERCENTAGE */}

      {tooltip.percentage !== undefined && (
        <div
          className="
            mt-0.5 flex
            items-center justify-between
            gap-4
          "
        >
          <span
            className="
              text-slate-500
              dark:text-slate-300
            "
          >
            Persentase
          </span>

          <strong className="tabular-nums">{formatPercentage(tooltip.percentage)}</strong>
        </div>
      )}
    </div>
  );
}

// =====================================
// CHART CARD
// =====================================

interface ChartCardProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function ChartCard({ title, children, className = "" }: ChartCardProps) {
  return (
    <section
      className={`
        report-chart-card

        min-w-0 w-full
        rounded-xl bg-white
        px-4 py-4 shadow-sm

        dark:bg-slate-900

        sm:p-5

        ${className}
      `}
    >
      <style>{chartAnimations}</style>

      <h2
        className="
          mb-4 text-sm
          font-medium leading-5

          text-slate-800
          dark:text-slate-200

          lg:font-semibold
        "
      >
        {title}
      </h2>

      {children}
    </section>
  );
}

// =====================================
// EMPTY STATE
// =====================================

export function NoData({ className = "" }: { className?: string }) {
  return (
    <div
      className={`
        report-chart-fade

        flex min-h-44
        items-center justify-center

        rounded-lg
        bg-slate-50 px-3

        text-center text-xs
        leading-5 text-slate-400

        dark:bg-slate-800/50

        ${className}
      `}
    >
      Tidak ada data pada periode yang dipilih.
    </div>
  );
}

// =====================================
// MONTH LABEL HELPERS
// =====================================

const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const fullMonthNames = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const englishMonthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getMonthIndex(label: string) {
  const normalized = String(label).trim().toLowerCase();

  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(normalized)) {
    return Number(normalized.slice(5)) - 1;
  }

  const firstWord = normalized.split(/\s+/)[0];

  return fullMonthNames.findIndex(
    (name, index) =>
      name.toLowerCase() === firstWord ||
      monthNames[index].toLowerCase() === firstWord ||
      englishMonthNames[index].toLowerCase() === firstWord ||
      englishMonthNames[index].slice(0, 3).toLowerCase() === firstWord,
  );
}

function formatMonthLabel(label: string) {
  const index = getMonthIndex(label);

  const year = String(label).match(/\b\d{4}\b/)?.[0];
  const month = monthNames[index];
  return month ? (year ? `${month} ${year}` : month) : label;
}

function formatFullMonth(label: string) {
  const index = getMonthIndex(label);

  const year = String(label).match(/\b\d{4}\b/)?.[0];

  const fullMonth = fullMonthNames[index];

  if (!fullMonth) return label;

  return year ? `${fullMonth} ${year}` : fullMonth;
}

// =====================================
// MONTHLY CHART
// =====================================

interface MonthlyChartProps {
  data: ReportSummary["monthly"];
  countLabel?: string;
}

export function MonthlyChart({ data, countLabel = "Jumlah tiket" }: MonthlyChartProps) {
  const { tooltip, activeKey, bind } = useChartTooltip();

  const max = Math.max(1, ...data.map((item) => item.count));

  if (data.length === 0) {
    return <NoData />;
  }

  return (
    <div className="min-w-0 w-full">
      <div
        className="
          min-w-0 w-full
          overflow-x-auto

          overscroll-x-contain pb-2
        "
      >
        <div
          className="
            relative grid h-48
            items-end gap-1.5

            sm:h-56 sm:gap-3
            lg:h-64 lg:gap-4
          "
          style={{
            gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,

            minWidth: data.length * 64,
          }}
        >
          {/* BASELINE */}

          <div
            className="
              pointer-events-none

              absolute inset-x-0 bottom-6

              border-b border-slate-100
              dark:border-slate-800
            "
          />

          {data.map(({ label, count }, index) => {
            const key = `monthly-${label}-${index}`;

            const active = activeKey === key;

            return (
              <div
                key={`${label}-${index}`}
                {...bind(key, {
                  title: formatFullMonth(label),
                  count,
                  countLabel,
                  color: "#0b4ca5",
                })}
                className="
                  group relative

                  flex h-full min-w-0
                  cursor-pointer flex-col
                  items-center

                  rounded-sm

                  focus-visible:outline-2
                  focus-visible:outline-blue-400
                "
              >
                {/* BAR AREA */}

                <div
                  className="
                    flex min-h-0
                    w-full flex-1

                    items-end
                    justify-center

                    pt-6
                  "
                >
                  <div
                    className={`
                      relative w-full
                      max-w-5

                      transition-transform
                      duration-200

                      sm:max-w-8
                      lg:max-w-10

                      ${active ? "scale-x-110" : "scale-x-100"}
                    `}
                    style={{
                      height: `${(Math.max(0, count) / max) * 100}%`,

                      minHeight: count > 0 ? 3 : 0,
                    }}
                  >
                    {/* COUNT */}

                    <span
                      className={`
                        report-chart-fade

                        absolute -top-5
                        left-1/2
                        -translate-x-1/2

                        whitespace-nowrap
                        text-[9px]
                        tabular-nums

                        sm:text-[10px]

                        ${
                          active
                            ? "font-semibold text-[#0b4ca5] dark:text-blue-400"
                            : "text-slate-600 dark:text-slate-200"
                        }
                      `}
                      style={{
                        animationDelay: `${Math.min(index, 12) * 70 + 400}ms`,
                      }}
                    >
                      {formatChartNumber(count)}
                    </span>

                    {/* ANIMATED BAR */}

                    <div
                      className={`
                        report-chart-bar

                        h-full w-full
                        rounded-t-md

                        transition-colors
                        duration-200

                        ${active ? "bg-[#38a6ed]" : "bg-[#0b4ca5]"}
                      `}
                      style={animationDelay(index)}
                    />
                  </div>
                </div>

                {/* MONTH LABEL */}

                <span
                  className={`
                    report-chart-fade

                    flex h-6 w-full
                    shrink-0 items-end
                    justify-center

                    whitespace-nowrap
                    text-[9px]

                    sm:text-[10px]
                    lg:text-xs

                    ${active ? "font-medium text-[#0b4ca5] dark:text-blue-400" : "text-slate-400"}
                  `}
                  style={animationDelay(index)}
                >
                  {formatMonthLabel(label)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <ChartTooltip tooltip={tooltip} />
    </div>
  );
}

// =====================================
// DONUT CHART
// =====================================

interface DonutSegment {
  label: string;
  count: number;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  total: number;
  centerLabel: string;
}

export function DonutChart({ segments, total, centerLabel }: DonutChartProps) {
  const { tooltip, activeKey, bind } = useChartTooltip();

  // =====================================
  // VALID SEGMENTS
  // =====================================

  const validSegments = segments
    .map((segment, index) => ({
      ...segment,
      key: `segment-${index}`,
    }))
    .filter((segment) => Number.isFinite(segment.count) && segment.count > 0);

  const segmentTotal = validSegments.reduce((sum, segment) => sum + segment.count, 0);

  // =====================================
  // SVG ARC CALCULATION
  // =====================================

  const radius = 61;

  const circumference = 2 * Math.PI * radius;

  const arcs = validSegments.map((segment, index) => {
    const previousCount = validSegments.slice(0, index).reduce((sum, item) => sum + item.count, 0);

    const length = (segment.count / segmentTotal) * circumference;

    const offset = (previousCount / segmentTotal) * circumference;

    return {
      ...segment,
      length,
      offset,
    };
  });

  // =====================================
  // TOOLTIP DATA
  // =====================================

  function tooltipData(segment: DonutSegment): ChartTooltipData {
    return {
      title: segment.label,

      count: segment.count,

      countLabel: `Jumlah ${centerLabel.toLowerCase()}`,

      percentage: calculatePercentage(segment.count, segmentTotal),

      color: segment.color,
    };
  }

  if (validSegments.length === 0) {
    return <NoData />;
  }

  return (
    <div
      className="
        grid min-w-0

        grid-cols-[minmax(0,42%)_minmax(0,1fr)]

        items-center gap-3
        py-2

        sm:gap-5

        lg:grid-cols-[144px_minmax(0,1fr)]
        lg:gap-5
      "
    >
      {/* ========================== */}
      {/* DONUT CHART */}
      {/* ========================== */}

      <div
        className="
          relative aspect-square
          w-full max-w-40

          justify-self-center

          lg:max-w-36
        "
      >
        <svg
          viewBox="0 0 160 160"
          className="
            report-chart-fade
            h-full w-full
            overflow-visible
          "
          aria-label={`Diagram ${centerLabel}`}
        >
          {/* BACKGROUND TRACK */}

          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            strokeWidth="24"
            className="
              stroke-slate-100
              dark:stroke-slate-800
            "
          />

          {/* INTERACTIVE SEGMENTS */}

          {arcs.map((segment) => {
            const active = activeKey === segment.key;

            const dimmed = activeKey !== null && !active;

            return (
              <circle
                key={segment.key}
                {...bind(segment.key, tooltipData(segment))}
                cx="80"
                cy="80"
                r={radius}
                fill="none"

                stroke={segment.color}

                strokeWidth={active ? 29 : 24}

                strokeDasharray={`${segment.length} ${Math.max(0, circumference - segment.length)}`}

                strokeDashoffset={-segment.offset}

                transform="rotate(-90 80 80)"

                opacity={dimmed ? 0.45 : 1}

                className="
                  cursor-pointer

                  transition-all
                  duration-200
                "
              />
            );
          })}
        </svg>

        {/* ========================== */}
        {/* DONUT CENTER */}
        {/* ========================== */}

        <div
          className="
            pointer-events-none

            absolute inset-[27%]

            flex flex-col
            items-center justify-center
          "
        >
          <strong
            className="
              report-donut-number

              text-center text-lg
              font-semibold
              leading-tight
              tabular-nums

              text-slate-800
              dark:text-slate-100

              sm:text-xl
            "
          >
            {formatChartNumber(total)}
          </strong>

          <span
            className="
              report-chart-fade

              text-center
              text-[10px] leading-4

              text-slate-400
            "
          >
            {centerLabel}
          </span>
        </div>
      </div>

      {/* ========================== */}
      {/* INTERACTIVE LEGEND */}
      {/* ========================== */}

      <div
        className="
          min-w-0 space-y-1.5
          sm:space-y-2
        "
      >
        {segments.map((segment, index) => {
          const key = `segment-${index}`;

          const active = activeKey === key;

          return (
            <div
              key={key}
              {...bind(key, tooltipData(segment))}
              className={`
                report-chart-legend

                grid min-w-0
                grid-cols-[10px_minmax(0,1fr)_auto]

                cursor-pointer
                items-start gap-1.5

                rounded-md py-0.5

                text-[10px] leading-4

                transition-colors
                duration-200

                sm:gap-2
                sm:text-[11px]

                focus-visible:outline-2
                focus-visible:outline-blue-400

                ${active ? "bg-blue-50 dark:bg-slate-700" : "bg-transparent"}
              `}
              style={animationDelay(index)}
            >
              {/* COLOR INDICATOR */}

              <span
                className="
                  mt-0.5 size-2.5
                  shrink-0 rounded-[1px]
                "
                style={{
                  backgroundColor: segment.color,
                }}
              />

              {/* LABEL */}

              <span
                className={`
                  min-w-0 wrap-break-word

                  ${
                    active
                      ? "font-medium text-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-300"
                  }
                `}
              >
                {segment.label}
              </span>

              {/* COUNT */}

              <span
                className="
                  whitespace-nowrap
                  text-right font-medium
                  tabular-nums

                  text-slate-700
                  dark:text-slate-100
                "
              >
                {formatChartNumber(segment.count)}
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
// CATEGORY CHART
// =====================================

interface CategoryChartProps {
  groups: ReportSummary["categories"];

  allGroups?: ReportSummary["categories"];
}

export function CategoryChart({ groups, allGroups = groups }: CategoryChartProps) {
  const { tooltip, activeKey, bind } = useChartTooltip();

  // =====================================
  // CALCULATE MAXIMUM VALUE
  // =====================================

  const max = Math.max(1, ...allGroups.flatMap((group) => group.items.map((item) => item.count)));

  const validGroups = groups.filter((group) => group.items.length > 0);

  if (validGroups.length === 0) {
    return <NoData />;
  }

  return (
    <div className="min-w-0 space-y-4">
      {validGroups.map((group, groupIndex) => {
        // =====================================
        // FULL GROUP TOTAL
        // =====================================

        const fullGroup = allGroups.find((item) => item.group === group.group);

        const groupTotal = (fullGroup?.items || group.items).reduce(
          (sum, item) => sum + item.count,
          0,
        );

        return (
          <div key={group.group} className="min-w-0">
            {/* GROUP TITLE */}

            <h3
              className="
                report-chart-fade

                mb-3 text-xs
                font-medium

                text-slate-600
                dark:text-slate-300

                lg:font-semibold
              "
            >
              {group.group}
            </h3>

            {/* CATEGORY ITEMS */}

            <div
              className="
                min-w-0 space-y-2.5
                lg:space-y-3
              "
            >
              {group.items.map((item, index) => {
                const key = `${group.group}-${item.label}-${index}`;

                const active = activeKey === key;

                const percentage = calculatePercentage(item.count, groupTotal);

                return (
                  <div
                    key={key}
                    {...bind(key, {
                      title: item.label,

                      subtitle: group.group,

                      count: item.count,

                      countLabel: "Jumlah tiket",

                      percentage,

                      color: "#0b4ca5",
                    })}
                    className="
                      report-chart-fade

                      grid min-w-0

                      grid-cols-[minmax(0,1fr)_auto]

                      cursor-pointer
                      items-center

                      gap-x-2 gap-y-1

                      rounded-sm

                      focus-visible:outline-2
                      focus-visible:outline-blue-400

                      lg:grid-cols-[minmax(150px,1fr)_minmax(0,3fr)_30px]
                      lg:gap-3
                    "
                    style={animationDelay(groupIndex * 3 + index)}
                  >
                    {/* LABEL */}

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
                            ? "text-[#0b4ca5] dark:text-blue-400"
                            : "text-slate-500 dark:text-slate-300"
                        }
                      `}
                    >
                      {item.label}
                    </span>

                    {/* PROGRESS BAR */}

                    <div
                      className="
                        h-2.5 overflow-hidden
                        rounded-full

                        bg-slate-100
                        dark:bg-slate-800
                      "
                    >
                      <div
                        className={`
                          report-category-bar

                          h-full rounded-full

                          transition-[width,background-color]
                          duration-200

                          ${active ? "bg-[#38a6ed]" : "bg-[#06469b]"}
                        `}
                        style={{
                          width: `${(Math.max(0, item.count) / max) * 100}%`,

                          ...animationDelay(groupIndex * 3 + index),
                        }}
                      />
                    </div>

                    {/* COUNT */}

                    <span
                      className={`
                        min-w-5 text-right
                        text-xs tabular-nums

                        ${
                          active
                            ? "font-semibold text-[#0b4ca5] dark:text-blue-400"
                            : "text-slate-700 dark:text-slate-100"
                        }
                      `}
                    >
                      {formatChartNumber(item.count)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* FLOATING TOOLTIP */}

      <ChartTooltip tooltip={tooltip} />
    </div>
  );
}
