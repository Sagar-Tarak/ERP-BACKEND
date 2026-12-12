import { describe, expect, test } from "bun:test";
import {
  formatCode,
  getPeriodKey,
  generateBatchCodes,
  generateNextCode,
  type DbExecutor,
  type EffectiveCodeConfig,
} from "./code-generator";

describe("code generator formatting", () => {
  test("formats fiscal year at the boundary", () => {
    expect(
      formatCode({
        prefix: "PO",
        dateFormat: "YYYY-YY",
        paddingLength: 4,
        number: 12,
        date: new Date(2026, 3, 1),
      }),
    ).toBe("PO-2026-27-0012");
    expect(getPeriodKey("yearly", new Date(2026, 2, 31))).toBe("2025-26");
    expect(getPeriodKey("yearly", new Date(2026, 3, 1))).toBe("2026-27");
  });

  test("uses explicit timezone for date tokens", () => {
    const date = new Date("2026-03-31T20:00:00.000Z");
    expect(
      formatCode({
        prefix: "PO",
        dateFormat: "YYYYMM",
        paddingLength: 2,
        number: 1,
        date,
        timezone: "Asia/Kolkata",
      }),
    ).toBe("PO-202604-01");
  });

  test("resets monthly but never for global sequences", () => {
    expect(getPeriodKey("monthly", new Date(2026, 11, 1))).toBe("2026-12");
    expect(getPeriodKey("never", new Date(2026, 11, 1))).toBe("GLOBAL");
  });

  test("reserves a contiguous batch with one atomic upsert", async () => {
    const config: EffectiveCodeConfig = {
      prefix: "PO",
      suffix: "",
      separator: "-",
      dateFormat: "none",
      resetFrequency: "never",
      paddingLength: 3,
      startNumber: 1,
      fiscalYearStart: "04-01",
    };
    let lastNumber = 0;
    let calls = 0;
    const executor = {
      codeSequences: {
        upsert: async (args: {
          create: { lastNumber: number };
          update: { lastNumber: { increment: number } };
        }) => {
          calls++;
          lastNumber = lastNumber
            ? lastNumber + args.update.lastNumber.increment
            : args.create.lastNumber;
          return { lastNumber };
        },
      },
    } as unknown as DbExecutor;
    expect(
      await generateBatchCodes("company", "PO", 3, { config, executor }),
    ).toEqual(["PO-001", "PO-002", "PO-003"]);
    expect(await generateNextCode("company", "PO", { config, executor })).toBe(
      "PO-004",
    );
    expect(calls).toBe(2);
  });
});
