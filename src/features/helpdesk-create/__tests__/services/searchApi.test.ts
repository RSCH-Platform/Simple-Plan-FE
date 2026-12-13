import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTicket,
  getAssetByUid,
  getAssetLocations,
  getAssetMaintenanceHistories,
  getAssets,
  searchAssets,
  searchUnits,
  searchUsersByName,
} from "../../services/searchApi";

const fetchMock = vi.fn();
vi.mock("@/lib/apiFetch", () => ({ apiFetch: (...args: unknown[]) => fetchMock(...args) }));
vi.mock("@/features/auth-login/services/authStorage", () => ({
  getToken: () => "fictional-token",
}));
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });

beforeEach(() => {
  fetchMock.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe("helpdesk search services", () => {
  it("encodes user searches and returns an empty list for malformed data", async () => {
    fetchMock.mockResolvedValue(json({ data: null }));
    expect(await searchUsersByName("A & B")).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/users/search?name=A+%26+B",
      expect.objectContaining({
        credentials: "include",
        headers: expect.objectContaining({ Authorization: "Bearer fictional-token" }),
      }),
    );
  });
  it("accepts both array and data-wrapped search responses", async () => {
    fetchMock
      .mockResolvedValueOnce(json([{ id: 1 }]))
      .mockResolvedValueOnce(json({ data: [{ id: 2 }] }));
    expect(await searchAssets(3, "pump")).toEqual([{ id: 1 }]);
    expect(await searchUnits("ward")).toEqual([{ id: 2 }]);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/assets/search?unit=3&search=pump");
  });
  it("fetches every page with asset filters", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ data: [{ id: 1 }], meta: { last_page: 2 } }))
      .mockResolvedValueOnce(json({ data: [{ id: 2 }], meta: { last_page: 2 } }));
    expect(await getAssets({ assetLocationId: 4, assetItemId: 0, search: " pump " })).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
    expect(fetchMock.mock.calls[1][0]).toBe(
      "/api/v1/assets?asset_location_id=4&asset_item_id=0&search=pump&per_page=100&page=2",
    );
  });
  it.each([{ data: null }, { data: [], last_page: 0 }, { data: [], last_page: 1.5 }])(
    "rejects invalid paginated responses",
    async (body) => {
      fetchMock.mockResolvedValue(json(body));
      await expect(getAssetLocations()).rejects.toThrow(/tidak valid/);
    },
  );
  it("propagates aborts, HTTP failures and network errors", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(getAssetLocations(controller.signal)).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(json({}, 500)).mockRejectedValueOnce(new TypeError("network"));
    await expect(searchUnits()).rejects.toThrow("HTTP 500");
    await expect(searchUnits()).rejects.toThrow("network");
  });
  it("normalizes a scanned asset and encodes its UID", async () => {
    fetchMock.mockResolvedValue(
      json({
        data: {
          id: 4,
          uid: "A/B",
          classification: " device ",
          name: " Pump ",
          detail_name: " Large ",
          brand: " ACME ",
          location: " Ward ",
          detail_location: " East ",
        },
      }),
    );
    expect(await getAssetByUid(" A/B ")).toMatchObject({
      id: 4,
      fullName: "Pump Large ACME",
      fullLocation: "Ward East",
      code: null,
      classification: "device",
    });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/assets/uid/A%2FB");
  });
  it("rejects empty, missing and malformed scanned assets", async () => {
    await expect(getAssetByUid(" ")).rejects.toThrow("UID inventaris tidak valid");
    fetchMock
      .mockResolvedValueOnce(json({}, 404))
      .mockResolvedValueOnce(json({ data: { id: 0, uid: "x" } }))
      .mockResolvedValueOnce(json({}, 503));
    await expect(getAssetByUid("x")).rejects.toThrow("Perangkat tidak ditemukan");
    await expect(getAssetByUid("x")).rejects.toThrow("Data inventaris dari server tidak valid");
    await expect(getAssetByUid("x")).rejects.toThrow("HTTP 503");
  });
  it("submits trimmed description and optional attachment as multipart data", async () => {
    const file = new File(["evidence"], "photo.png", { type: "image/png" });
    fetchMock.mockResolvedValue(json({ data: { id: 8 } }));
    expect(
      await createTicket({
        reporter_id: 2,
        asset_id: 4,
        service: "tik",
        description: " broken pump ",
        initial_evidence: file,
      }),
    ).toEqual({ data: { id: 8 } });
    const init = fetchMock.mock.calls[0][1];
    expect(init.body.get("description")).toBe("broken pump");
    expect(init.body.get("reporter_id")).toBe("2");
    expect(init.body.get("asset_id")).toBe("4");
    expect(init.body.get("initial_evidence")).toBe(file);
    expect(init.headers).not.toHaveProperty("Content-Type");
  });
  it("reports failed creation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json({}, 422));
    await expect(createTicket({ service: "sarpras", description: "x" })).rejects.toThrow(
      "HTTP 422",
    );
  });
  it("validates asset IDs and sorts maintenance history newest first", async () => {
    await expect(getAssetMaintenanceHistories(0)).rejects.toThrow("ID inventaris tidak valid");
    fetchMock.mockResolvedValue(
      json({
        data: {
          maintenance_histories: [
            { id: 1, executed_at: null },
            { id: 2, executed_at: "2025-01-01" },
            { id: 3, executed_at: "2026-01-01" },
          ],
        },
      }),
    );
    expect((await getAssetMaintenanceHistories(4)).map((row) => row.id)).toEqual([3, 2, 1]);
  });
  it.each([{}, { data: {} }])("rejects missing maintenance data", async (body) => {
    fetchMock.mockResolvedValue(json(body));
    await expect(getAssetMaintenanceHistories(4)).rejects.toThrow();
  });
});
