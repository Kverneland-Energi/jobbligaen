export const TIME_ZONE = "Europe/Oslo";

export function formatDateTime(d: Date) {
  return d.toLocaleString("nb-NO", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE });
}

/** Value for <input type="datetime-local"> in Oslo time. */
export function toOsloLocalInput(d: Date | null) {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d); // "2026-12-01 08:00"
  return parts.replace(" ", "T");
}

/** Parses a datetime-local value as Oslo time. */
export function fromOsloLocalInput(value: string): Date | null {
  if (!value) return null;
  const asUtc = new Date(`${value}:00Z`);
  if (Number.isNaN(asUtc.getTime())) return null;
  // Find Oslo's offset at that moment and correct for it.
  const oslo = new Date(asUtc.toLocaleString("en-US", { timeZone: TIME_ZONE }));
  const utc = new Date(asUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(asUtc.getTime() - (oslo.getTime() - utc.getTime()));
}
