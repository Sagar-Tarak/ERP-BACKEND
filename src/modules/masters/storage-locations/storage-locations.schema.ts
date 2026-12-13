import { z } from "zod";
export const createStorageLocationSchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(150),
  warehouseId: z.string().trim().min(1),
  locationType: z.enum(["receiving", "storage", "quarantine", "dispatch"]),
  isActive: z.boolean().default(true),
});
export const updateStorageLocationSchema =
  createStorageLocationSchema.partial();
export type CreateStorageLocationInput = z.infer<
  typeof createStorageLocationSchema
>;
export type UpdateStorageLocationInput = z.infer<
  typeof updateStorageLocationSchema
>;
