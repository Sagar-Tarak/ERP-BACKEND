import { describe, expect, test } from "bun:test";
import { listTenantLookup, lookupQuerySchema } from "./lookup";

describe("tenant lookup scoping", () => {
  test("applies companyId, soft-delete, active filter, narrow select, and capped limit", async () => {
    let capturedArgs: Record<string, unknown> | undefined;
    const mockExecutor = {
      unitsOfMeasure: {
        findMany(args: Record<string, unknown>) {
          capturedArgs = args;
          return Promise.resolve([
            { id: "u1", name: "Kilogram", abbreviation: "KG" },
          ]);
        },
      },
    };

    const rows = await listTenantLookup(
      "unitsOfMeasure",
      "cmp-1",
      { search: "kilo", limit: "999" },
      {
        select: { id: true, name: true, abbreviation: true },
        searchFields: ["name", "abbreviation"],
        executor: mockExecutor,
      },
    );

    expect(rows).toEqual([{ id: "u1", name: "Kilogram", abbreviation: "KG" }]);
    expect(capturedArgs).toEqual({
      where: {
        companyId: "cmp-1",
        deletedAt: null,
        isActive: true,
        OR: [
          { name: { contains: "kilo", mode: "insensitive" } },
          { abbreviation: { contains: "kilo", mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, abbreviation: true },
      orderBy: { name: "asc" },
      take: 50,
    });
  });

  test("lookupQuerySchema bounds limit to 1..50", () => {
    expect(lookupQuerySchema.safeParse({ limit: "25" }).success).toBe(true);
    expect(lookupQuerySchema.safeParse({ limit: "51" }).success).toBe(false);
    expect(lookupQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
  });
});
