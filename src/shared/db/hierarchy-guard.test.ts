import { describe, expect, test } from "bun:test";
import type { Prisma } from "../../generated/prisma/client";
import { assertHierarchyParent } from "./hierarchy-guard";

describe("tenant hierarchy guard", () => {
  for (const model of ["departments", "branches"] as const) {
    test(`${model} rejects self-parenting and ancestor cycles`, async () => {
      const rows: Record<string, string | null> = {
        parent: "child",
        child: null,
      };
      const delegate = {
        findFirst: async (args: {
          where: { id: string; companyId: string };
        }) =>
          args.where.companyId === "tenant" && args.where.id in rows
            ? { parentId: rows[args.where.id] }
            : null,
      };
      const tx = {
        $queryRaw: async () => [],
        [model]: delegate,
      } as unknown as Prisma.TransactionClient;
      await expect(
        assertHierarchyParent(tx, model, "tenant", "child", "child"),
      ).rejects.toThrow("cycle");
      await expect(
        assertHierarchyParent(tx, model, "tenant", "child", "parent"),
      ).rejects.toThrow("cycle");
      await expect(
        assertHierarchyParent(tx, model, "other", "child", "parent"),
      ).rejects.toThrow("Parent not found");
    });
  }
});
