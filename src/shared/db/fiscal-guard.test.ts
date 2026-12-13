import { describe, expect, test } from "bun:test";
import type { DbExecutor } from "../engines/code-generator";
import { assertOpenFiscalPeriod } from "./fiscal-guard";

describe("fiscal period lock guard", () => {
  const date = new Date("2026-05-15T10:00:00Z");

  test("allows posting when no financial year is configured and not required", async () => {
    const executor = {
      financialYears: { findFirst: async () => null },
    } as unknown as DbExecutor;

    expect(await assertOpenFiscalPeriod("cmp-1", date, { executor })).toEqual({
      financialYearId: null,
      financialPeriodId: null,
    });
  });

  test("rejects closed financial year and locked period", async () => {
    const closedYear = {
      financialYears: {
        findFirst: async () => ({
          id: "fy-1",
          name: "FY 2026-27",
          isLocked: false,
          isClosed: true,
        }),
      },
    } as unknown as DbExecutor;

    await expect(
      assertOpenFiscalPeriod("cmp-1", date, { executor: closedYear }),
    ).rejects.toThrow("Financial year 'FY 2026-27' is closed");

    const lockedPeriod = {
      financialYears: {
        findFirst: async () => ({
          id: "fy-1",
          name: "FY 2026-27",
          isLocked: false,
          isClosed: false,
        }),
      },
      financialPeriods: {
        findFirst: async () => ({
          id: "fp-1",
          name: "May 2026",
          isLocked: true,
        }),
      },
    } as unknown as DbExecutor;

    await expect(
      assertOpenFiscalPeriod("cmp-1", date, { executor: lockedPeriod }),
    ).rejects.toThrow("Financial period 'May 2026' is locked");
  });

  test("returns open year and period ids", async () => {
    const open = {
      financialYears: {
        findFirst: async () => ({
          id: "fy-1",
          name: "FY 2026-27",
          isLocked: false,
          isClosed: false,
        }),
      },
      financialPeriods: {
        findFirst: async () => ({
          id: "fp-1",
          name: "May 2026",
          isLocked: false,
        }),
      },
    } as unknown as DbExecutor;

    expect(
      await assertOpenFiscalPeriod("cmp-1", date, { executor: open }),
    ).toEqual({ financialYearId: "fy-1", financialPeriodId: "fp-1" });
  });
});
