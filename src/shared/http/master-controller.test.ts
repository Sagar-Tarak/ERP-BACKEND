import { describe, expect, test } from "bun:test";
import type { Request, Response } from "express";
import { createMasterController } from "./master-controller";

function mockResponse() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    locals: {
      companyId: "company-1",
      user: { id: "user-1" },
      validatedQuery: { page: 1, limit: 20 },
      validatedParams: { id: "rec-1" },
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("createMasterController", () => {
  test("returns paginated envelope on list and delegates standard CRUD operations", async () => {
    const controller = createMasterController({
      list: async () => ({
        rows: [{ id: "rec-1", name: "Alpha" }],
        meta: { page: 1, limit: 20, total: 42, totalPages: 3 },
      }),
      lookup: async () => [{ id: "rec-1", name: "Alpha" }],
      get: async (_companyId, id) => ({ id, name: "Alpha" }),
      create: async (_companyId, body: { name: string }) => ({
        id: "rec-2",
        name: body.name,
      }),
      update: async (_companyId, id, body: { name?: string }) => ({
        id,
        name: body.name ?? "Alpha",
      }),
      remove: async (_companyId, id) => ({ id, isActive: false }),
    });

    const listRes = mockResponse();
    await controller.list({} as Request, listRes as unknown as Response);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body).toEqual({
      success: true,
      data: [{ id: "rec-1", name: "Alpha" }],
      meta: { page: 1, limit: 20, total: 42, totalPages: 3 },
    });

    const createRes = mockResponse();
    await controller.create(
      { body: { name: "Beta" } } as Request,
      createRes as unknown as Response,
    );
    expect(createRes.statusCode).toBe(201);
    expect(createRes.body).toEqual({
      success: true,
      data: { id: "rec-2", name: "Beta" },
    });

    const getRes = mockResponse();
    await controller.getById({} as Request, getRes as unknown as Response);
    expect(getRes.body).toEqual({
      success: true,
      data: { id: "rec-1", name: "Alpha" },
    });
  });
});
