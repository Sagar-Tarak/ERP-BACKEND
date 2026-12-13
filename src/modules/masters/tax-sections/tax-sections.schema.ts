import { z } from "zod";
export const createTaxSectionSchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});
export const updateTaxSectionSchema = createTaxSectionSchema.partial();
export type CreateTaxSectionInput = z.infer<typeof createTaxSectionSchema>;
export type UpdateTaxSectionInput = z.infer<typeof updateTaxSectionSchema>;
