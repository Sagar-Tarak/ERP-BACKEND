import { getCurrentRequestTimezone } from "../context/request-context";

const DEFAULT_TIMEZONE = "Asia/Kolkata";
const formatters = new Map<string, Intl.DateTimeFormat>();

export function resolveValidTimezone(timezone?: string | null): string {
  const candidate = timezone?.trim() || DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: candidate });
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function formatter(timezone: string) {
  let value = formatters.get(timezone);
  if (!value) {
    value = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatters.set(timezone, value);
  }
  return value;
}

export function businessDateString(
  date = new Date(),
  timezone?: string | null,
): string {
  const { year, month, day } = getBusinessDateParts(date, timezone);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getBusinessDateParts(
  date = new Date(),
  timezone?: string | null,
): { year: number; month: number; day: number } {
  const parts = formatter(
    resolveValidTimezone(timezone ?? getCurrentRequestTimezone()),
  ).formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}
