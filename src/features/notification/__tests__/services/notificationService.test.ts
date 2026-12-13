import { beforeEach, describe, expect, it, vi } from "vitest";
import { mapNotification, notificationService } from "../../services/notificationService";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/apiFetch", () => ({ apiFetch: mocks.fetch }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: mocks.token }));
vi.mock("@/config/api", () => ({ API_BASE_URL: "/api/v1" }));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.token.mockReturnValue("fictional");
});
describe("notification service", () => {
  it("fetches notifications with authorization", async () => {
    const data = { data: [], unread_count: 0 };
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify(data)));
    expect(await notificationService.getNotifications()).toEqual(data);
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/v1/notifications",
      expect.objectContaining({
        method: "GET",
        headers: { Accept: "application/json", Authorization: "Bearer fictional" },
      }),
    );
  });
  it("omits authorization when no token exists", async () => {
    mocks.token.mockReturnValue(null);
    mocks.fetch.mockResolvedValue(new Response("{}"));
    await notificationService.getNotifications();
    expect(mocks.fetch.mock.calls[0][1].headers).toEqual({ Accept: "application/json" });
  });
  it("encodes identifiers and marks one or all as read", async () => {
    mocks.fetch.mockResolvedValue(new Response(null, { status: 204 }));
    await notificationService.markAsRead("A/B");
    await notificationService.markAllAsRead();
    expect(mocks.fetch.mock.calls[0][0]).toBe("/api/v1/notifications/A%2FB/read");
    expect(mocks.fetch.mock.calls[1][0]).toBe("/api/v1/notifications/read-all");
    expect(mocks.fetch.mock.calls[0][1].method).toBe("PATCH");
  });
  it("reports server messages and fallback HTTP errors", async () => {
    mocks.fetch
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Denied" }), { status: 403 }))
      .mockResolvedValueOnce(new Response("bad", { status: 500 }));
    await expect(notificationService.getNotifications()).rejects.toThrow("Status: 503");
    await expect(notificationService.markAsRead("1")).rejects.toThrow("Denied");
    await expect(notificationService.markAllAsRead()).rejects.toThrow("Status: 500");
  });
  it("propagates network failures", async () => {
    mocks.fetch.mockRejectedValue(new TypeError("network"));
    await expect(notificationService.getNotifications()).rejects.toThrow("network");
  });
  it("maps a response into a display notification and resolves its target", () => {
    const mapped = mapNotification({
      id: "1",
      title: "Repair",
      subtitle: "Done",
      ticket_id: null,
      nomor_tiket: null,
      url: null,
      target: { feature: "inventory", subfeature: "maintenance", resource_id: 3 },
      is_read: false,
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(mapped).toMatchObject({
      id: "1",
      message: "Done",
      category: "sistem",
      isRead: false,
      url: "/maintenance/3",
      createdAtRaw: "2026-01-01T00:00:00Z",
    });
    expect(mapped.createdAt).toContain("2026");
  });
});
