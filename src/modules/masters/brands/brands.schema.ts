import { z } from "zod";
export const createBrandSchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});
export const updateBrandSchema = createBrandSchema.partial();
export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type UpdateBrandInput = z.infer<typeof updateBrandSchema>;
