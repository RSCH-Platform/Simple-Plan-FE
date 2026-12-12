import type { RestoreRecord } from "../types/backup.types";

export function formatDate(value: string | null | undefined, detail = false): string {
  if (!value || Number.isNaN(Date.parse(value))) {
    return "-";
  }

  const date = new Date(value);

  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: detail ? "2-digit" : "short",
    year: "numeric",
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(date)
    .replace(/\./g, ":");

  return `${formattedDate} ${formattedTime}`;
}

// ==========================================
// DATA HELPERS
// ==========================================

export function getFileName(record: RestoreRecord): string {
  return (
    record.backup_source?.file_name ??
    record.backup_source?.filename ??
    `Backup #${record.backup_history_id}`
  );
}
