import { describe, expect, test } from "bun:test";
import { createExchangeRateSchema } from "./exchange-rates.schema";
describe("exchange rate input", () => {
  const base = {
    fromCurrencyId: "usd",
    toCurrencyId: "inr",
    effectiveDate: "2026-01-01",
  };
  test("accepts exact positive rates", () => {
    expect(
      createExchangeRateSchema.parse({ ...base, rate: "123456789012.123456" })
        .rate,
    ).toBe("123456789012.123456");
  });
  test("rejects invalid rates, dates, and currency pairs", () => {
    for (const rate of ["0", "-1", "1.0000001", "NaN"])
      expect(
        createExchangeRateSchema.safeParse({ ...base, rate }).success,
      ).toBe(false);
    expect(
      createExchangeRateSchema.safeParse({
        ...base,
        rate: "1",
        toCurrencyId: "usd",
      }).success,
    ).toBe(false);
    expect(
      createExchangeRateSchema.safeParse({
        ...base,
        rate: "1",
        effectiveDate: "2026-02-30",
      }).success,
    ).toBe(false);
  });
});
