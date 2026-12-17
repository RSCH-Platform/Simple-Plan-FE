import { describe, expect, it } from "vitest";
import { resolveNotificationUrl } from "../../utils/notificationUrl";
import type { NotificationApi } from "../../types/notification.types";
const base: NotificationApi = {
  id: "n1",
  title: "Notice",
  subtitle: "Detail",
  ticket_id: null,
  nomor_tiket: null,
  url: null,
  is_read: false,
  created_at: "2026-01-01T00:00:00Z",
};
describe("resolveNotificationUrl", () => {
  it.each([
    [{ feature: "inventory", subfeature: "maintenance", resource_id: "A/B" }, "/maintenance/A%2FB"],
    [{ feature: "design-requests", subfeature: null, resource_id: 42 }, "/design-graphic/42"],
  ])("prioritizes supported targets", (target, expected) => {
    expect(resolveNotificationUrl({ ...base, target, url: "/fallback" })).toBe(expected);
  });
  it.each([
    ["/inventory/asset-maintenances/A%2FB?x=1", "/maintenance/A%2FB"],
    ["/design-requests/42#detail", "/design-graphic/42"],
    ["/helpdesk/tik/1", "/helpdesk/tik/1"],
    ["https://example.test", null],
    ["//example.test/path", null],
    [null, null],
  ])("maps fallback URL %s", (url, expected) => {
    expect(resolveNotificationUrl({ ...base, url })).toBe(expected);
  });
  it("falls back when the target is unknown or missing its ID", () => {
    expect(
      resolveNotificationUrl({
        ...base,
        target: { feature: "inventory", subfeature: "maintenance", resource_id: null },
        url: "/dashboard",
      }),
    ).toBe("/dashboard");
  });
});
