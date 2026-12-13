import { describe, expect, it } from "vitest";
import { formatDate, getFileName } from "../../utils/restoreHistoryUtils";
import type { RestoreRecord } from "../../types/backup.types";
describe("restore history utilities", () => {
  it.each([null, undefined, "", "not-a-date"])("returns a dash for invalid dates", (value) => {
    expect(formatDate(value)).toBe("-");
  });
  it("formats a timestamp in Jakarta time", () => {
    expect(formatDate("2026-01-01T00:00:00Z", true)).toBe("01/01/2026 07:00");
  });
  it("uses the source filename or a backup ID fallback", () => {
    const record = {
      backup_history_id: 7,
      backup_source: { file_name: "fiction.zip" },
    } as RestoreRecord;
    expect(getFileName(record)).toBe("fiction.zip");
    expect(getFileName({ ...record, backup_source: { filename: "legacy.zip" } })).toBe(
      "legacy.zip",
    );
    expect(getFileName({ ...record, backup_source: null })).toBe("Backup #7");
  });
});
