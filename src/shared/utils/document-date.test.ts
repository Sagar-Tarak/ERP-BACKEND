import { expect, test } from "bun:test";
import {
  businessDateString,
  getBusinessDateParts,
  resolveValidTimezone,
} from "./document-date";

test("projects dates into business timezone", () => {
  const instant = new Date("2026-03-31T20:00:00.000Z");
  expect(businessDateString(instant, "Asia/Kolkata")).toBe("2026-04-01");
  expect(getBusinessDateParts(instant, "America/New_York")).toEqual({
    year: 2026,
    month: 3,
    day: 31,
  });
  expect(resolveValidTimezone("bad/timezone")).toBe("Asia/Kolkata");
});
