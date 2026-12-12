import { expect, test } from "bun:test";
import { defineQueryConfig, executeQuery } from "./query-engine";

test("query engine enforces tenant scope, filters, sort allowlist, and pagination", async () => {
  let findArgs: any;
  let countArgs: any;
  const executor = {
    items: {
      findMany: async (args: any) => {
        findArgs = args;
        return [{ id: "1" }];
      },
      count: async (args: any) => {
        countArgs = args;
        return 21;
      },
    },
  } as any;
  const config = defineQueryConfig({
    model: "items",
    softDelete: true,
    defaultSort: { field: "name", direction: "asc" },
    columns: [
      { field: "name", type: "string", searchable: true, sortable: true },
      {
        field: "status",
        type: "enum",
        filterable: true,
        enumValues: ["active", "inactive"],
      },
    ],
  });
  const result = await executeQuery(
    config,
    "company-1",
    {
      search: "bolt",
      status: "active",
      sortBy: "name",
      sortOrder: "desc",
      page: "2",
      limit: "10",
    },
    { executor },
  );
  expect(findArgs.where).toMatchObject({
    companyId: "company-1",
    deletedAt: null,
    status: "active",
  });
  expect(findArgs.where.OR).toEqual([
    { name: { contains: "bolt", mode: "insensitive" } },
  ]);
  expect(findArgs.orderBy).toEqual({ name: "desc" });
  expect(findArgs.skip).toBe(10);
  expect(findArgs.take).toBe(10);
  expect(countArgs.where).toEqual(findArgs.where);
  expect(result.meta.totalPages).toBe(3);
});

test("query engine rejects invalid enum and missing tenant values", async () => {
  const config = defineQueryConfig({
    model: "items",
    defaultSort: { field: "name", direction: "asc" },
    columns: [
      {
        field: "status",
        type: "enum",
        filterable: true,
        enumValues: ["active"],
      },
    ],
  });
  await expect(
    executeQuery(
      config,
      "company-1",
      { status: "bad" },
      { executor: { items: {} } as any },
    ),
  ).rejects.toThrow("Invalid status");
  await expect(
    executeQuery(config, undefined, {}, { executor: {} as any }),
  ).rejects.toThrow("Missing company context");
});

test("query engine runs custom filter builders and rejects malformed paging", async () => {
  let where: any;
  const executor = {
    items: {
      findMany: async (args: any) => {
        where = args.where;
        return [];
      },
      count: async () => 0,
    },
  } as any;
  const config = defineQueryConfig({
    model: "items",
    defaultSort: { field: "name", direction: "asc" },
    columns: [
      {
        field: "range",
        type: "string",
        filterable: true,
        filterBuilder: (value) => ({ amount: { gte: Number(value) } }),
      },
    ],
  });
  await executeQuery(config, "company-1", { range: "10" }, { executor });
  expect(where.amount).toEqual({ gte: 10 });
  await expect(
    executeQuery(config, "company-1", { page: "0" }, { executor }),
  ).rejects.toThrow("Invalid page");
  await expect(
    executeQuery(config, "company-1", { limit: "bad" }, { executor }),
  ).rejects.toThrow("Invalid limit");
});
