import type { Response } from "express";
import type { z } from "zod";
import { fail } from "../http/response";

/**
 * Parses a request body with a Zod schema and sends a standardized 400 on failure.
 */
export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown,
  res: Response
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
  res: Response
): z.infer<T> | null {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    fail(res, 400, "Invalid query parameters", parsed.error.flatten());
    return null;
  }
  return parsed.data;
}
