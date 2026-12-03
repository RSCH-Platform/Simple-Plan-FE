/** Serialize a local date-time with its UTC offset for API requests. */
export function toIsoDateTimeWithOffset(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Waktu yang diberikan tidak valid.");

  const pad = (number: number) => String(number).padStart(2, "0");
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(absoluteOffset / 60))}:${pad(absoluteOffset % 60)}`;
}
