// =====================================
// FORMAT CHART NUMBER
// =====================================

export function formatChartNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

// =====================================
// CALCULATE PERCENTAGE
// =====================================

export function calculatePercentage(count: number, total: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }

  return (count / total) * 100;
}

// =====================================
// FORMAT PERCENTAGE
// =====================================

export function formatPercentage(value: number): string {
  return `${value.toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  })}%`;
}
