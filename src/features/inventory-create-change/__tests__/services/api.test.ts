import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPost, apiPostJson } from "../../services/api";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/apiFetch", () => ({ apiFetch: mocks.fetch }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: mocks.token }));
vi.mock("@/config/api", () => ({ API_BASE_URL: "/api/v1" }));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.token.mockReturnValue("fictional");
});
describe("inventory API client", () => {
  it("sends authorized GET requests", async () => {
    mocks.fetch.mockResolvedValue(new Response('{"data":[]}'));
    expect(await apiGet("/assets")).toEqual({ data: [] });
    expect(mocks.fetch).toHaveBeenCalledWith("/api/v1/assets", {
      method: "GET",
      headers: { Accept: "application/json", Authorization: "Bearer fictional" },
    });
  });
  it("sends multipart without a content type override", async () => {
    const body = new FormData();
    body.append("name", "Pump");
    mocks.fetch.mockResolvedValue(new Response("{}"));
    await apiPost("/assets", body);
    expect(mocks.fetch.mock.calls[0][1]).toMatchObject({ method: "POST", body });
    expect(mocks.fetch.mock.calls[0][1].headers).not.toHaveProperty("Content-Type");
  });
  it("sends JSON and omits absent authorization", async () => {
    mocks.token.mockReturnValue(null);
    mocks.fetch.mockResolvedValue(new Response("{}"));
    await apiPostJson("/asset-items", { name: "Pump" });
    expect(mocks.fetch.mock.calls[0][1]).toEqual({
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: '{"name":"Pump"}',
    });
  });
  it("reports HTTP errors and API messages", async () => {
    mocks.fetch
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(new Response('{"message":"Invalid"}', { status: 422 }))
      .mockResolvedValueOnce(new Response("bad", { status: 503 }));
    await expect(apiGet("/assets")).rejects.toThrow("API Error: 500");
    await expect(apiPost("/assets", new FormData())).rejects.toThrow("Invalid");
    await expect(apiPostJson("/assets", {})).rejects.toThrow("Status: 503");
  });
  it("propagates network errors", async () => {
    mocks.fetch.mockRejectedValue(new TypeError("network"));
    await expect(apiGet("/assets")).rejects.toThrow("network");
  });
});
