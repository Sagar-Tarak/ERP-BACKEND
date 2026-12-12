import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { validateBody, validateParams, validateQuery } from "./validate";

function run(
  handler: ReturnType<typeof validateBody>,
  request: Record<string, unknown>,
) {
  let status = 200;
  let payload: unknown;
  let nextCalled = false;
  const res = {
    locals: {},
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      payload = value;
      return this;
    },
  };
  handler(request as never, res as never, () => {
    nextCalled = true;
  });
  return {
    request,
    locals: res.locals as Record<string, unknown>,
    status,
    payload,
    nextCalled,
  };
}

describe("route validation", () => {
  test("body applies Zod normalization", () => {
    const result = run(
      validateBody(z.object({ code: z.string().trim().toUpperCase() })),
      { body: { code: " ab " } },
    );
    expect(result.nextCalled).toBe(true);
    expect(result.request.body).toEqual({ code: "AB" });
  });

  test("bad body uses the API error envelope", () => {
    const result = run(validateBody(z.object({ code: z.string().min(1) })), {
      body: {},
    });
    expect(result.nextCalled).toBe(false);
    expect(result.status).toBe(400);
    expect(result.payload).toMatchObject({
      success: false,
      error: "Validation failed",
    });
  });

  test("query and params reject invalid values", () => {
    const query = run(
      validateQuery(z.object({ limit: z.coerce.number().int().min(1) })),
      { query: { limit: "0" } },
    );
    expect(query.status).toBe(400);
    const params = run(validateParams(z.object({ id: z.string().uuid() })), {
      params: { id: "bad" },
    });
    expect(params.status).toBe(400);
  });

  test("query and params store parsed values", () => {
    const query = run(
      validateQuery(z.object({ limit: z.coerce.number().int() })),
      { query: { limit: "2" } },
    );
    expect(query.locals.validatedQuery).toEqual({ limit: 2 });
    const params = run(validateParams(z.object({ id: z.string().trim() })), {
      params: { id: " x " },
    });
    expect(params.locals.validatedParams).toEqual({ id: "x" });
  });
});
