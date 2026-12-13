import { describe, expect, test } from "bun:test";
import { createTdsPayeeRateSchema } from "./tds-payee-rates.schema";
describe("TDS payee rate input", () => {
  const base = {
    tdsNatureId: "nature",
    tdsPayeeCategoryId: "category",
    rate: "2.50",
    panMissingRate: "20",
    effectiveFrom: "2026-04-01",
  };
  test("accepts exact bounded rates", () => {
    expect(createTdsPayeeRateSchema.parse(base).rate).toBe("2.50");
  });
  test("rejects invalid rates and dates", () => {
    for (const rate of ["-1", "101", "1.001", "NaN"])
      expect(
        createTdsPayeeRateSchema.safeParse({ ...base, rate }).success,
      ).toBe(false);
    expect(
      createTdsPayeeRateSchema.safeParse({ ...base, effectiveTo: "2026-03-31" })
        .success,
    ).toBe(false);
  });
});
