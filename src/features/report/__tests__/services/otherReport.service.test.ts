import { describe, expect, it } from "vitest";
import {
  getInventoryAssets,
  getOtherReportRows,
  getWorkItems,
  type WorkItem,
} from "../../services/otherReport.service";
import type { ReportFilters } from "../../types/report.types";
const filters: ReportFilters = {
  module: "inventaris",
  startDate: "",
  endDate: "",
  classification: "all",
  status: "all",
  location: "all",
  service: "all",
};
describe("other report filtering", () => {
  it("applies all inventory filters and maps rows", () => {
    const sample = getInventoryAssets(filters)[0];
    const selected = {
      ...filters,
      classification: sample.classification,
      status: sample.status,
      location: sample.location,
    };
    expect(
      getInventoryAssets(selected).every(
        (item) =>
          item.classification === sample.classification &&
          item.status === sample.status &&
          item.location === sample.location,
      ),
    ).toBe(true);
    expect(getOtherReportRows(selected)[0]).toMatchObject({
      ID: sample.id,
      Klasifikasi: sample.classification,
    });
  });
  it("filters work by date and maintenance classification", () => {
    const items: WorkItem[] = [
      {
        id: "1",
        month: "2024-01",
        classification: "IT",
        status: "Done",
        group: "A",
        condition: "Good",
        duration: 1,
      },
      {
        id: "2",
        month: "2024-02",
        classification: "Other",
        status: "Done",
        group: "B",
        condition: "Good",
        duration: 2,
      },
    ];
    expect(
      getWorkItems(items, {
        ...filters,
        module: "maintenance",
        startDate: "2024-01",
        endDate: "2024-02",
        classification: "IT",
      }),
    ).toEqual([items[0]]);
    expect(getOtherReportRows({ ...filters, module: "helpdesk" })).toEqual([]);
  });
});
