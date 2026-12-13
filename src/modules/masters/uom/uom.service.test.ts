import { describe, expect, test } from "bun:test";
import type { DbExecutor } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { createUom, deactivateUom, listUoms, updateUom } from "./uom.service";

function memoryUoms() {
  const rows = new Map<string, Record<string, unknown>>();
  const matches = (
    row: Record<string, unknown>,
    where: Record<string, unknown>,
  ) =>
    Object.entries(where).every(([key, value]) => {
      if (key === "id" && value && typeof value === "object" && "not" in value)
        return row.id !== value.not;
      return row[key] === value;
    });
  const executor = {
    unitsOfMeasure: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) =>
        [...rows.values()].find((row) => matches(row, where)) ?? null,
      findMany: async ({ where }: { where: Record<string, unknown> }) =>
        [...rows.values()].filter((row) => matches(row, where)),
      count: async ({ where }: { where: Record<string, unknown> }) =>
        [...rows.values()].filter((row) => matches(row, where)).length,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row: Record<string, unknown> = {
          ...data,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        rows.set(String(row.id), row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const row = { ...rows.get(where.id), ...data };
        rows.set(where.id, row);
        return row;
      },
    },
  } as unknown as DbExecutor;
  return { executor, rows };
}

describe("UOM CRUD", () => {
  test("creates, lists, updates, and deactivates inside one company", async () => {
    const { executor } = memoryUoms();
    const created = await createUom(
      "company-1",
      { name: "Kilogram", abbreviation: "KG", type: "weight", isActive: true },
      executor,
    );
    expect(created).toMatchObject({
      companyId: "company-1",
      abbreviation: "KG",
      isActive: true,
    });
    expect((await listUoms("company-2", {}, executor)).rows).toEqual([]);
    expect((await listUoms("company-1", {}, executor)).rows).toHaveLength(1);
    expect(
      (await updateUom("company-1", created.id, { name: "Kilo" }, executor))
        .name,
    ).toBe("Kilo");
    expect(
      (await deactivateUom("company-1", created.id, executor)).isActive,
    ).toBe(false);
  });

  test("reports duplicate abbreviations and missing tenant records", async () => {
    const { executor } = memoryUoms();
    const created = await createUom(
      "company-1",
      { name: "Kilogram", abbreviation: "KG", type: "weight", isActive: true },
      executor,
    );
    try {
      await createUom(
        "company-1",
        { name: "Other", abbreviation: "KG", type: "weight", isActive: true },
        executor,
      );
      throw new Error("duplicate unexpectedly succeeded");
    } catch (error) {
      expect((error as AppError).status).toBe(409);
    }
    try {
      await updateUom("company-2", created.id, { name: "Foreign" }, executor);
      throw new Error("cross-tenant update unexpectedly succeeded");
    } catch (error) {
      expect((error as AppError).status).toBe(404);
    }
  });
});
