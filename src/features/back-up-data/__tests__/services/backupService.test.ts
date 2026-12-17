import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backupService, BackupApiError } from "../../services/backupService";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/apiFetch", () => ({ apiFetch: mocks.fetch }));
vi.mock("@/config/api", () => ({ API_BASE_URL: "/api/v1" }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: mocks.token }));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.token.mockReturnValue("fictional");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
describe("backup service", () => {
  it("builds backup filters and maps records and pagination", async () => {
    mocks.fetch.mockResolvedValue(
      json({
        data: [
          {
            id: 7,
            filename: "fiction.zip",
            created_at: "2026-01-01",
            type: "automatic",
            status: "success",
            file_size: 1048576,
            file_exists: false,
          },
        ],
        meta: { current_page: 2, last_page: 3, total: 21, per_page: 10 },
      }),
    );
    const result = await backupService.getBackups(2, 10, {
      search: "ignored",
      type: "automatic",
      status: "success",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    });
    expect(result.backups[0]).toMatchObject({
      id: "7",
      fileName: "fiction.zip",
      fileSize: 1,
      performedBy: "Sistem",
      fileAvailable: false,
    });
    expect(result.meta).toMatchObject({ current_page: 2, last_page: 3, total: 21 });
    expect(mocks.fetch.mock.calls[0][0]).toBe(
      "/api/v1/backups?page=2&per_page=10&type=automatic&status=success&date_from=2026-01-01&date_to=2026-01-31",
    );
    expect((mocks.fetch.mock.calls[0][1].headers as Headers).get("Authorization")).toBe(
      "Bearer fictional",
    );
  });
  it("accepts nested collections and fallback backup values", async () => {
    mocks.fetch.mockResolvedValue(
      json({
        data: {
          data: [
            {
              id: 9,
              created_at: "2026-01-01",
              type: "manual",
              status: "pending",
              user: { name: "Ayu" },
            },
          ],
        },
      }),
    );
    expect((await backupService.getBackups()).backups[0]).toMatchObject({
      fileName: "Backup #9",
      performedBy: "Ayu",
      fileSize: 0,
      fileAvailable: true,
    });
  });
  it("validates malformed backup and restore responses", async () => {
    mocks.fetch
      .mockResolvedValueOnce(json({ data: {} }))
      .mockResolvedValueOnce(json({ data: [] }))
      .mockResolvedValueOnce(json({ data: {} }));
    await expect(backupService.getBackups()).rejects.toThrow("Format riwayat backup");
    await expect(
      backupService.getRestores(1, { status: "all", startDate: "", endDate: "" }),
    ).rejects.toThrow("Format riwayat pemulihan");
    await expect(backupService.getRestore("1")).rejects.toThrow("Format detail pemulihan");
  });
  it("constructs restore history filters and encodes detail IDs", async () => {
    const signal = new AbortController().signal;
    mocks.fetch
      .mockResolvedValueOnce(json({ data: [], meta: {} }))
      .mockResolvedValueOnce(json({ data: { id: 1 } }));
    await backupService.getRestores(
      2,
      { status: "failed", backupHistoryId: "3", startDate: "2026-01-01", endDate: "2026-01-31" },
      signal,
    );
    expect(mocks.fetch.mock.calls[0][0]).toBe(
      "/api/v1/restores?page=2&per_page=10&status=failed&backup_history_id=3&start_date=2026-01-01&end_date=2026-01-31",
    );
    expect(mocks.fetch.mock.calls[0][1].signal).toBe(signal);
    expect(await backupService.getRestore("A/B")).toEqual({ id: 1 });
    expect(mocks.fetch.mock.calls[1][0]).toBe("/api/v1/restores/A%2FB");
  });
  it("blocks restoration without the exact confirmation or a valid ID", async () => {
    await expect(backupService.createRestore("7", "pulihkan")).rejects.toThrow("Ketik PULIHKAN");
    await expect(backupService.createRestore("0", "PULIHKAN")).rejects.toThrow(
      "ID file backup tidak valid",
    );
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("translates confirmation to the backend contract and reads a restore ID", async () => {
    mocks.fetch.mockResolvedValue(json({ data: { restore_id: "42" } }));
    expect(await backupService.createRestore("7", "PULIHKAN")).toEqual({ id: 42 });
    expect(mocks.fetch.mock.calls[0][0]).toBe("/api/v1/restores");
    expect(JSON.parse(mocks.fetch.mock.calls[0][1].body)).toEqual({
      backup_history_id: 7,
      confirmation: "RESTORE",
    });
  });
  it("maps and saves weekly and monthly schedules", async () => {
    mocks.fetch
      .mockResolvedValueOnce(
        json({
          data: {
            is_active: true,
            frequency: "weekly",
            backup_time: "03:30:00",
            day_of_week: 2,
            day_of_month: null,
          },
        }),
      )
      .mockResolvedValue(json({}));
    expect(await backupService.getSchedule()).toEqual({
      enabled: true,
      frequency: "weekly",
      time: "03:30",
      dayOfWeek: 2,
      dayOfMonth: 1,
    });
    await backupService.saveSchedule({
      enabled: true,
      frequency: "monthly",
      time: "02:00",
      dayOfWeek: 1,
      dayOfMonth: 10,
    });
    expect(JSON.parse(mocks.fetch.mock.calls[1][1].body)).toEqual({
      is_active: true,
      frequency: "monthly",
      backup_time: "02:00",
      day_of_month: 10,
    });
  });
  it("sends manual creation and encoded deletion requests", async () => {
    mocks.fetch.mockResolvedValue(json({}));
    await backupService.createBackup();
    await backupService.deleteBackup("A/B");
    expect(mocks.fetch.mock.calls[0][1].method).toBe("POST");
    expect(mocks.fetch.mock.calls[1][0]).toBe("/api/v1/backups/A%2FB");
    expect(mocks.fetch.mock.calls[1][1].method).toBe("DELETE");
  });
  it("reports validation, maintenance and network errors", async () => {
    mocks.fetch
      .mockResolvedValueOnce(json({ errors: { name: ["Required"] } }, 422))
      .mockResolvedValueOnce(json({}, 503))
      .mockRejectedValueOnce(new TypeError("network"));
    await expect(backupService.createBackup()).rejects.toMatchObject({
      message: "Required",
      status: 422,
      name: "BackupApiError",
    });
    await expect(backupService.createBackup()).rejects.toBeInstanceOf(BackupApiError);
    await expect(backupService.createBackup()).rejects.toThrow("network");
  });
  it("downloads a blob with a safe generated name and revokes the object URL", async () => {
    vi.useFakeTimers();
    const create = vi.fn(() => "blob:fiction");
    const revoke = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    mocks.fetch.mockResolvedValue(new Response("zip"));
    try {
      await backupService.downloadBackup("7", "bad.txt");
      expect(click).toHaveBeenCalledOnce();
      expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe("backup-7.zip");
      expect((mocks.fetch.mock.calls[0][1].headers as Headers).get("Accept")).toBe(
        "application/zip",
      );
      vi.runAllTimers();
      expect(revoke).toHaveBeenCalledWith("blob:fiction");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
