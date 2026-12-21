import { describe, expect, it } from "vitest";
import {
  calculatePercentage,
  formatChartNumber,
  formatPercentage,
  getMonthsInRange,
  isValidMonth,
  normalizeMonthlyData,
} from "../../utils/chartUtils";

describe("chart utilities", () => {
  it.each([
    ["2024-01", true],
    ["2024-12", true],
    ["2024-00", false],
    ["2024-13", false],
    ["24-01", false],
  ])("validates month %s", (month, valid) => expect(isValidMonth(month)).toBe(valid));
  it("formats counts and percentages in Indonesian locale", () => {
    expect(formatChartNumber(1234)).toBe("1.234");
    expect(formatPercentage(12.345)).toBe("12,35%");
  });
  it.each([
    [5, 10, 50],
    [0, 0, 0],
    [2, -1, 0],
    [Infinity, 5, 0],
    [1, NaN, 0],
  ])("calculates a safe percentage", (count, total, result) =>
    expect(calculatePercentage(count, total)).toBe(result),
  );
  it("includes both endpoints across a year boundary", () =>
    expect(getMonthsInRange("2024-11", "2025-02")).toEqual([
      "2024-11",
      "2024-12",
      "2025-01",
      "2025-02",
    ]));
  it("returns no months for invalid or reversed ranges", () => {
    expect(getMonthsInRange("bad", "2024-01")).toEqual([]);
    expect(getMonthsInRange("2024-02", "2024-01")).toEqual([]);
  });
  it("normalizes aliases, aggregates duplicates and fills missing months", () =>
    expect(
      normalizeMonthlyData(
        [
          { label: "Jan", count: 2 },
          { label: "2024-01", count: 3 },
          { label: "Mar 2024", count: 4 },
        ],
        "2024-01",
        "2024-03",
      ),
    ).toEqual([
      { label: "2024-01", count: 5 },
      { label: "2024-02", count: 0 },
      { label: "2024-03", count: 4 },
    ]));
  it("rejects ambiguous months and negative values", () => {
    expect(() => normalizeMonthlyData([{ label: "Jan", count: 1 }])).toThrow("periode yang jelas");
    expect(() => normalizeMonthlyData([{ label: "2024-01", count: -1 }])).toThrow("tidak valid");
  });
  it("returns an empty series when no data or range is provided", () =>
    expect(normalizeMonthlyData([])).toEqual([]));
});
