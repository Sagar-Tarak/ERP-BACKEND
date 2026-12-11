import { z } from "zod";

export const taxRateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z.string().trim().min(1).max(30).toUpperCase(),
  rate: z.union([z.number().min(0), z.string().min(1)]),
  type: z.enum(["percentage", "fixed"]).default("percentage"),
  inputTaxAccountId: z.string().min(1).nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateTaxRateSchema = taxRateSchema.partial();

export const taxGroupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  taxRateIds: z.array(z.string().min(1)).min(1),
  isActive: z.boolean().optional().default(true),
});

export type CreateTaxRateInput = z.infer<typeof taxRateSchema>;
export type UpdateTaxRateInput = z.infer<typeof updateTaxRateSchema>;
export type CreateTaxGroupInput = z.infer<typeof taxGroupSchema>;
