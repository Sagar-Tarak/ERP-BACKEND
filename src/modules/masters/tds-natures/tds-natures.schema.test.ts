import { describe, expect, test } from "bun:test";
import { createTdsNatureSchema } from "./tds-natures.schema";
describe("TDS nature threshold", () => {
  const base = { code: "194C", name: "Contracts", taxSectionId: "section" };
  test("accepts exact decimal amounts", () => {
    expect(
      createTdsNatureSchema.parse({
        ...base,
        thresholdAmount: "12345678901.1234",
      }).thresholdAmount,
    ).toBe("12345678901.1234");
  });
  test("rejects negative, invalid and excessive precision amounts", () => {
    for (const thresholdAmount of [
      "-1",
      "NaN",
      "1.00001",
      "123456789012",
      "Infinity",
    ])
      expect(
        createTdsNatureSchema.safeParse({ ...base, thresholdAmount }).success,
      ).toBe(false);
  });
});
