export function formatChartNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

export function calculatePercentage(count: number, total: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0) return 0;
  return (count / total) * 100;
}

export function formatPercentage(value: number): string {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

export type MonthlyChartItem = { label: string; count: number };

export function isValidMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function getMonthsInRange(start: string, end: string): string[] {
  if (!isValidMonth(start) || !isValidMonth(end) || start > end) return [];
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  const months: string[] = [];
  for (let i = sy * 12 + sm - 1; i <= ey * 12 + em - 1; i++) {
    months.push(
      `${String(Math.floor(i / 12)).padStart(4, "0")}-${String((i % 12) + 1).padStart(2, "0")}`,
    );
  }
  return months;
}

const monthAliases = [
  ["jan", "januari", "january"],
  ["feb", "februari", "february"],
  ["mar", "maret", "march"],
  ["apr", "april"],
  ["mei", "may"],
  ["jun", "juni", "june"],
  ["jul", "juli", "july"],
  ["agu", "ags", "agustus", "aug", "august"],
  ["sep", "sept", "september"],
  ["okt", "oktober", "oct", "october"],
  ["nov", "november"],
  ["des", "desember", "dec", "december"],
];

function monthKey(label: string, singleYear?: string): string | undefined {
  const value = label.trim().toLowerCase();
  if (isValidMonth(value)) return value;
  const [name, explicitYear, ...rest] = value.split(/\s+/);
  if (rest.length) return undefined;
  const year = explicitYear || singleYear;
  if (!year || !/^\d{4}$/.test(year)) return undefined;
  const month = monthAliases.findIndex((aliases) => aliases.includes(name)) + 1;
  return month ? `${year}-${String(month).padStart(2, "0")}` : undefined;
}

export function normalizeMonthlyData(
  data: MonthlyChartItem[],
  start?: string,
  end?: string,
): MonthlyChartItem[] {
  const singleYear =
    start &&
    end &&
    isValidMonth(start) &&
    isValidMonth(end) &&
    start.slice(0, 4) === end.slice(0, 4)
      ? start.slice(0, 4)
      : undefined;
  const counts = new Map<string, number>();
  for (const item of data) {
    const key = monthKey(item.label, singleYear);
    if (!key)
      throw new Error(
        "Data bulanan tidak memiliki periode yang jelas. API harus mengirim bulan dalam format YYYY-MM untuk laporan lintas tahun.",
      );
    if (!Number.isFinite(item.count) || item.count < 0)
      throw new Error("Jumlah pada data bulanan tidak valid.");
    counts.set(key, (counts.get(key) ?? 0) + item.count);
  }
  const labels = [...counts.keys()].sort();
  const first = start || labels[0];
  const last = end || labels[labels.length - 1];
  if (!first || !last) return [];
  return getMonthsInRange(first, last).map((label) => ({ label, count: counts.get(label) ?? 0 }));
}
