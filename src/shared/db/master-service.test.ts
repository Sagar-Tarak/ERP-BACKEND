import { describe, expect, test } from "bun:test";
import type { Prisma } from "../../generated/prisma/client";
import { createMasterService } from "./master-service";

describe("master service", () => {
  test("update checks tenant inside the same transaction before writing", async () => {
    const events: string[] = [];
    const tx = {
      brands: {
        findFirst: async (args: { where: unknown }) => {
          events.push(`find:${JSON.stringify(args.where)}`);
          return { id: "brand-1" };
        },
      },
    };
    const service = createMasterService({
      model: "brands",
      label: "Brand",
      query: {
        model: "brands",
        defaultSort: { field: "name", direction: "asc" },
        columns: [],
      },
      lookup: { select: { id: true }, searchFields: [] },
      transaction: async (callback) => {
        events.push("transaction");
        return callback(tx as unknown as Prisma.TransactionClient);
      },
      create: async () => ({}),
      update: async (_tx, companyId, id) => {
        events.push(`update:${companyId}:${id}`);
        return {};
      },
    });
    await service.update("company-a", "brand-1", {});
    expect(events).toEqual([
      "transaction",
      'find:{"companyId":"company-a","deletedAt":null,"id":"brand-1"}',
      "update:company-a:brand-1",
    ]);
  });
  test("update rejects a record outside the tenant before invoking the write", async () => {
    let wrote = false;
    let where: unknown;
    const tx = {
      brands: {
        findFirst: async (args: { where: unknown }) => {
          where = args.where;
          return null;
        },
      },
    };
    const service = createMasterService({
      model: "brands",
      label: "Brand",
      query: {
        model: "brands",
        defaultSort: { field: "name", direction: "asc" },
        columns: [],
      },
      lookup: { select: { id: true }, searchFields: [] },
      transaction: async (callback) =>
        callback(tx as unknown as Prisma.TransactionClient),
      create: async () => ({}),
      update: async () => {
        wrote = true;
        return {};
      },
    });
    await expect(service.update("company-a", "foreign-id", {})).rejects.toThrow(
      "Brand not found",
    );
    expect(wrote).toBe(false);
    expect(where).toEqual({
      companyId: "company-a",
      deletedAt: null,
      id: "foreign-id",
    });
  });
});
