import { describe, expect, test } from "bun:test";
import { createCurrencySchema } from "./currencies.schema";
describe("currency input", () => {
  test("normalizes a three-letter code and defaults decimal places", () => {
    expect(
      createCurrencySchema.parse({ code: "inr", name: "Rupee", symbol: "₹" }),
    ).toMatchObject({ code: "INR", decimalPlaces: 2 });
  });
  test("rejects malformed codes and decimal places", () => {
    expect(
      createCurrencySchema.safeParse({
        code: "US",
        name: "Dollar",
        symbol: "$",
      }).success,
    ).toBe(false);
    expect(
      createCurrencySchema.safeParse({
        code: "USD",
        name: "Dollar",
        symbol: "$",
        decimalPlaces: -1,
      }).success,
    ).toBe(false);
  });
});
