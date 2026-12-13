import { describe, expect, test } from "bun:test";
import { monthlyPeriods } from "./fiscal-periods";

describe("monthly fiscal periods", () => {
  test("cover partial months without crossing the fiscal year", () => {
    const start = new Date("2026-01-15T00:00:00Z");
    const end = new Date("2026-03-12T00:00:00Z");
    const periods = monthlyPeriods(start, end);
    expect(periods).toHaveLength(3);
    expect(periods[0].startDate).toEqual(start);
    expect(periods[2].endDate).toEqual(end);
    for (let i = 1; i < periods.length; i++)
      expect(periods[i].startDate.getTime()).toBe(
        periods[i - 1].endDate.getTime() + 1,
      );
  });
  test("rejects inverted dates and unbounded ranges", () => {
    expect(() =>
      monthlyPeriods(new Date("2027-01-01"), new Date("2026-01-01")),
    ).toThrow();
    expect(() =>
      monthlyPeriods(new Date("2020-01-01"), new Date("2031-01-01")),
    ).toThrow();
  });
});
