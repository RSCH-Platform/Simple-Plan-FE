import type { CSSProperties, ReactNode } from "react";

import type { ReportSummary } from "../types/report.types";

// =====================================
// CHART ANIMATIONS
// =====================================

const chartAnimations = `
  @property --report-donut-angle {
    syntax: "<angle>";
    initial-value: 360deg;
    inherits: false;
  }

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

  @keyframes report-donut-sweep {
    from {
      --report-donut-angle: 0deg;
    }
    to {
      --report-donut-angle: 360deg;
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

  .report-donut-wrapper {
    transition: transform 0.3s ease;
  }

  .report-donut-wrapper:hover {
    transform: scale(1.04);
  }

  .report-donut-sweep {
    --report-donut-angle: 360deg;

    mask-image: conic-gradient(
      #000 0deg var(--report-donut-angle),
      transparent var(--report-donut-angle) 360deg
    );

    -webkit-mask-image: conic-gradient(
      #000 0deg var(--report-donut-angle),
      transparent var(--report-donut-angle) 360deg
    );

    animation: report-donut-sweep
      1s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .report-donut-number {
    animation: report-number-enter
      0.55s cubic-bezier(0.22, 1, 0.36, 1) both;

    animation-delay: 150ms;
  }

  .report-chart-legend {
    animation: report-legend-enter 0.4s ease-out both;
  }

  @media (prefers-reduced-motion: reduce) {
    .report-chart-card,
    .report-chart-fade,
    .report-chart-bar,
    .report-category-bar,
    .report-donut-wrapper,
    .report-donut-sweep,
    .report-donut-number,
    .report-chart-legend {
      animation: none !important;
      transition: none !important;
      transform: none !important;
    }

    .report-donut-sweep {
      --report-donut-angle: 360deg;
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
        min-w-0 rounded-xl bg-white p-4
        shadow-sm dark:bg-slate-900
        ${className}
      `}
    >
      {/* ANIMATION STYLES */}
      <style>{chartAnimations}</style>

      <h2
        className="
          mb-4 text-sm font-semibold
          text-slate-700 dark:text-slate-200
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
        flex min-h-44 items-center justify-center
        rounded-lg bg-slate-50 px-3
        text-center text-xs text-slate-400
        dark:bg-slate-800/50
        ${className}
      `}
    >
      Tidak ada data pada periode yang dipilih.
    </div>
  );
}

// =====================================
// MONTHLY CHART
// =====================================

interface MonthlyChartProps {
  data: ReportSummary["monthly"];
}

export function MonthlyChart({ data }: MonthlyChartProps) {
  const max = Math.max(1, ...data.map((item) => item.count));

  return (
    <div
      className="
        flex h-48 items-end gap-2
        border-b border-slate-100 pb-1
        sm:gap-4 dark:border-slate-800
      "
      role="img"
      aria-label="Grafik jumlah tiket per bulan"
    >
      {data.map(({ label, count }, index) => (
        <div
          key={label}
          className="
            group relative
            flex h-full min-w-0 flex-1
            flex-col items-center justify-end
          "
        >
          {/* BAR CONTAINER */}

          <div
            className="
              flex h-[calc(100%-24px)]
              w-full items-end justify-center
              pt-5
            "
          >
            <div
              className="relative w-full max-w-9"
              style={{
                height: `${(count / max) * 100}%`,
                minHeight: count ? 3 : 0,
              }}
            >
              {/* COUNT */}

              <span
                className="
                  report-chart-fade
                  absolute -top-5 left-1/2
                  -translate-x-1/2
                  text-[10px] font-semibold
                  text-slate-700 dark:text-slate-200
                "
                style={{
                  animationDelay: `${index * 70 + 400}ms`,
                }}
              >
                {count || ""}
              </span>

              {/* ANIMATED BAR */}

              <div
                className="
                  report-chart-bar
                  h-full w-full rounded-t-sm
                  bg-[#0b4ca5]
                  transition-colors duration-200
                  group-hover:bg-[#2879d0]
                "
                style={animationDelay(index)}
                title={`${label}: ${count} tiket`}
              />
            </div>
          </div>

          {/* MONTH LABEL */}

          <span
            className="
              report-chart-fade
              mt-1 flex h-5 items-center
              text-[10px] text-slate-400
              transition-colors duration-200
              group-hover:text-[#0b4ca5]
              dark:group-hover:text-blue-400
            "
            style={animationDelay(index)}
          >
            {label}
          </span>
        </div>
      ))}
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
  // =====================================
  // FILTER VALID SEGMENTS
  // =====================================

  const validSegments = segments.filter((segment) => segment.count > 0);

  const segmentTotal = validSegments.reduce((sum, segment) => sum + segment.count, 0);

  // =====================================
  // CALCULATE GRADIENT
  // =====================================

  const gradientParts = validSegments.reduce<{
    current: number;
    colors: string[];
  }>(
    (acc, segment) => {
      const start = segmentTotal ? (acc.current / segmentTotal) * 100 : 0;

      const next = acc.current + segment.count;

      const end = segmentTotal ? (next / segmentTotal) * 100 : 0;

      return {
        current: next,
        colors: [...acc.colors, `${segment.color} ${start}% ${end}%`],
      };
    },
    {
      current: 0,
      colors: [],
    },
  );

  const gradient = gradientParts.colors.join(", ");

  // =====================================
  // DONUT STYLE
  // =====================================

  const style: CSSProperties = {
    background: `conic-gradient(
      ${gradient || "#e2e8f0 0% 100%"}
    )`,
  };

  // =====================================
  // RENDER
  // =====================================

  return (
    <div
      className="
        flex flex-col items-center gap-5
        sm:flex-row
      "
    >
      {/* ========================== */}
      {/* DONUT */}
      {/* ========================== */}

      <div
        className="
          report-donut-wrapper
          relative size-36 shrink-0
          rounded-full
        "
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${segment.count}`).join(", ")}
      >
        {/* BACKGROUND TRACK */}

        <div
          className="
            absolute inset-0 rounded-full
            bg-slate-100 dark:bg-slate-800
          "
        />

        {/* ANIMATED DONUT */}

        <div
          className="
            report-donut-sweep
            absolute inset-0 rounded-full
          "
          style={style}
        />

        {/* DONUT CENTER */}

        <div
          className="
            absolute inset-[19%]
            flex flex-col
            items-center justify-center
            rounded-full bg-white
            dark:bg-slate-900
          "
        >
          <strong
            className="
              report-donut-number
              text-xl text-slate-800
              dark:text-slate-100
            "
          >
            {total}
          </strong>

          <span
            className="
              report-chart-fade
              text-[10px] text-slate-400
            "
          >
            {centerLabel}
          </span>
        </div>
      </div>

      {/* ========================== */}
      {/* LEGEND */}
      {/* ========================== */}

      <div
        className="
          w-full min-w-0 flex-1
          space-y-1.5
        "
      >
        {segments.map((segment, index) => (
          <div
            key={segment.label}
            className="
              report-chart-legend
              flex items-center gap-2
              rounded-md px-1 py-0.5
              text-[11px]
              transition-colors duration-200
              hover:bg-slate-50
              dark:hover:bg-slate-800
            "
            style={animationDelay(index)}
            title={`${segment.label}: ${segment.count}`}
          >
            {/* COLOR INDICATOR */}

            <span
              className="
                size-2 shrink-0 rounded-sm
              "
              style={{
                backgroundColor: segment.color,
              }}
            />

            {/* STATUS LABEL */}

            <span
              className="
                min-w-0 flex-1 truncate
                text-slate-500
                dark:text-slate-300
              "
            >
              {segment.label}
            </span>

            {/* STATUS COUNT */}

            <span
              className="
                font-medium text-slate-700
                dark:text-slate-100
              "
            >
              {segment.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// =====================================
// CATEGORY CHART
// =====================================

interface CategoryChartProps {
  groups: ReportSummary["categories"];
}

export function CategoryChart({ groups }: CategoryChartProps) {
  const max = Math.max(1, ...groups.flatMap((group) => group.items.map((item) => item.count)));

  return (
    <div className="space-y-5">
      {groups
        .filter((group) => group.items.length > 0)
        .map((group, groupIndex) => (
          <div key={group.group}>
            {/* GROUP TITLE */}

            <h3
              className="
                report-chart-fade
                mb-2 text-xs font-semibold
                text-slate-600
                dark:text-slate-300
              "
            >
              {group.group}
            </h3>

            {/* CATEGORY ITEMS */}

            <div className="space-y-2">
              {group.items.map((item, index) => (
                <div
                  key={item.label}
                  className="
                    report-chart-fade
                    group
                    grid items-center gap-3
                    grid-cols-[minmax(85px,1fr)_minmax(0,3fr)_30px]
                    sm:grid-cols-[minmax(150px,1fr)_minmax(0,3fr)_30px]
                  "
                  style={animationDelay(groupIndex * 3 + index)}
                >
                  {/* LABEL */}

                  <span
                    className="
                      truncate text-xs
                      text-slate-500
                      transition-colors duration-200
                      group-hover:text-[#0b4ca5]
                      dark:text-slate-300
                      dark:group-hover:text-blue-400
                    "
                    title={item.label}
                  >
                    {item.label}
                  </span>

                  {/* PROGRESS BAR */}

                  <div
                    className="
                      h-2 overflow-hidden
                      rounded-full bg-slate-100
                      dark:bg-slate-800
                    "
                    title={`${item.label}: ${item.count}`}
                  >
                    <div
                      className="
                        report-category-bar
                        h-full rounded-full
                        bg-[#0b4ca5]
                        transition-[width,background-color]
                        duration-500
                        group-hover:bg-[#2879d0]
                      "
                      style={{
                        width: `${(item.count / max) * 100}%`,
                        ...animationDelay(groupIndex * 3 + index),
                      }}
                    />
                  </div>

                  {/* COUNT */}

                  <span
                    className="
                      text-right text-xs
                      font-semibold
                      text-slate-700
                      dark:text-slate-100
                    "
                  >
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
