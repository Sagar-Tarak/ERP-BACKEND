import { describe, expect, test } from "bun:test";
import type { DbExecutor } from "../engines/code-generator";
import { AppError } from "../http/errors";
import { findTenantRecordOrThrow } from "./tenant-guard";

describe("tenant lookup", () => {
  test("includes company and soft delete filters", async () => {
    let where: unknown;
    const executor = {
      items: {
        findFirst: async (args: { where: unknown }) => {
          where = args.where;
          return { id: "item-1" };
        },
      },
    } as unknown as DbExecutor;
    const row = await findTenantRecordOrThrow(
      "items",
      "item-1",
      "company-1",
      "Item",
      executor,
    );
    expect(row.id).toBe("item-1");
    expect(where).toEqual({
      id: "item-1",
      companyId: "company-1",
      deletedAt: null,
    });
  });

  test("does not expose another tenant's record", async () => {
    const executor = {
      items: { findFirst: async () => null },
    } as unknown as DbExecutor;
    try {
      await findTenantRecordOrThrow(
        "items",
        "item-1",
        "company-2",
        "Item",
        executor,
      );
      throw new Error("lookup unexpectedly succeeded");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).status).toBe(404);
    }
  });
});
