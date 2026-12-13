import { z } from "zod";
export const createTdsPayeeCategorySchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(150),
  isActive: z.boolean().default(true),
});
export const updateTdsPayeeCategorySchema =
  createTdsPayeeCategorySchema.partial();
export type CreateTdsPayeeCategoryInput = z.infer<
  typeof createTdsPayeeCategorySchema
>;
export type UpdateTdsPayeeCategoryInput = z.infer<
  typeof updateTdsPayeeCategorySchema
>;
