import { z } from "zod";

export const uomTypeSchema = z.enum([
  "weight",
  "volume",
  "length",
  "quantity",
  "time",
  "other",
]);

export const createUomSchema = z.object({
  name: z.string().trim().min(1).max(100),
  abbreviation: z.string().trim().min(1).max(20).toUpperCase(),
  type: uomTypeSchema.default("quantity"),
  isActive: z.boolean().optional().default(true),
});

export const updateUomSchema = createUomSchema.partial();

export const createConversionSchema = z.object({
  fromUomId: z.string().min(1),
  toUomId: z.string().min(1),
  conversionFactor: z.union([z.number().positive(), z.string().min(1)]),
});

export type CreateUomInput = z.infer<typeof createUomSchema>;
export type UpdateUomInput = z.infer<typeof updateUomSchema>;
export type CreateConversionInput = z.infer<typeof createConversionSchema>;
