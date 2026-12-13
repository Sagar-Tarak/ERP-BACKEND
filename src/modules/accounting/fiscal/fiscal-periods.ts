import { AppError } from "../../../shared/http/errors";

export function monthlyPeriods(startDate: Date, endDate: Date) {
  if (
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime()) ||
    startDate > endDate
  )
    throw AppError.badRequest("Invalid financial year dates");
  const periods: {
    periodNumber: number;
    name: string;
    startDate: Date;
    endDate: Date;
  }[] = [];
  let start = new Date(startDate);
  while (start <= endDate) {
    if (periods.length >= 120)
      throw AppError.badRequest("Financial year exceeds 120 months");
    const next = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
    );
    const end = new Date(Math.min(next.getTime() - 1, endDate.getTime()));
    periods.push({
      periodNumber: periods.length + 1,
      name: start.toLocaleString("en", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
      startDate: start,
      endDate: end,
    });
    start = next;
  }
  return periods;
}
