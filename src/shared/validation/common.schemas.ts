import { z } from "zod";

const nonEmptyId = z.string().trim().min(1);

export const idParamSchema = z.object({ id: nonEmptyId });

export function paramsSchema<const K extends readonly string[]>(...keys: K) {
  const shape = Object.fromEntries(keys.map((key) => [key, nonEmptyId]));
  return z.object(shape);
}

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  search: z.string().trim().optional(),
});
