import type { Response, RequestHandler } from "express";
import type { z } from "zod";
import { z as zod } from "zod";
import { fail } from "../http/response";

export function validateBody(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const data = parseBody(schema, req.body, res);
    if (data === null) return;
    res.locals.validatedBody = data as Record<string, unknown>;
    req.body = data;
    next();
  };
}

export function validateQuery(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const data = parseQuery(schema, req.query, res);
    if (data === null) return;
    res.locals.validatedQuery = data as Record<string, unknown>;
    next();
  };
}

export function validateParams(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      fail(res, 400, "Invalid path parameters", parsed.error.flatten());
      return;
    }
    res.locals.validatedParams = parsed.data as Record<string, unknown>;
    req.params = parsed.data as Record<string, string>;
    next();
  };
}

export const listQuerySchema = zod
  .object({
    search: zod.string().optional(),
    activeOnly: zod.enum(["true", "false"]).optional(),
    page: zod
      .string()
      .regex(/^[1-9]\d*$/)
      .optional(),
    limit: zod
      .string()
      .regex(/^\d+$/)
      .refine((value) => Number(value) >= 1 && Number(value) <= 500)
      .optional(),
    sortOrder: zod.enum(["asc", "desc"]).optional(),
    categoryId: zod.string().optional(),
    costCenterId: zod.string().optional(),
    departmentId: zod.string().optional(),
    financialYear: zod.string().optional(),
    groupId: zod.string().optional(),
    nature: zod.string().optional(),
    parentId: zod.string().optional(),
    status: zod.string().optional(),
    type: zod.string().optional(),
    companyId: zod.string().optional(),
  })
  .passthrough();

/**
 * Parses a request body with a Zod schema and sends a standardized 400 on failure.
 */
export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown,
  res: Response,
): z.infer<T> | null {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    fail(res, 400, "Validation failed", parsed.error.flatten());
    return null;
  }
  return parsed.data;
}

/**
 * Parses query parameters with a Zod schema and sends a standardized 400 on failure.
 */
export function parseQuery<T extends z.ZodTypeAny>(
  schema: T,
  query: unknown,
  res: Response,
): z.infer<T> | null {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    fail(res, 400, "Invalid query parameters", parsed.error.flatten());
    return null;
  }
  return parsed.data;
}
