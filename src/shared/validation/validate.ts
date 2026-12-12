import type { RequestHandler } from "express";
import { z } from "zod";
import { fail } from "../http/response";

export function validateBody(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      fail(res, 400, "Validation failed", parsed.error.flatten());
      return;
    }
    res.locals.validatedBody = parsed.data as Record<string, unknown>;
    req.body = parsed.data;
    next();
  };
}

export function validateQuery(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      fail(res, 400, "Invalid query parameters", parsed.error.flatten());
      return;
    }
    res.locals.validatedQuery = parsed.data as Record<string, unknown>;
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

export const listQuerySchema = z
  .object({
    search: z.string().optional(),
    activeOnly: z.enum(["true", "false"]).optional(),
    page: z
      .string()
      .regex(/^[1-9]\d*$/)
      .optional(),
    limit: z
      .string()
      .regex(/^\d+$/)
      .refine((value) => Number(value) >= 1 && Number(value) <= 500)
      .optional(),
    sortBy: z.string().optional(),
    sortOrder: zodSortOrder(),
    categoryId: z.string().optional(),
    costCenterId: z.string().optional(),
    departmentId: z.string().optional(),
    financialYear: z.string().optional(),
    groupId: z.string().optional(),
    nature: z.string().optional(),
    parentId: z.string().optional(),
    status: z.string().optional(),
    type: z.string().optional(),
    companyId: z.string().optional(),
  })
  .passthrough();

function zodSortOrder() {
  return z.enum(["asc", "desc"]).optional();
}
