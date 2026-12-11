import { z } from "zod";

export const createCostCenterSchema = z.object({
  name: z.string().trim().min(1).max(120),
  departmentId: z.string().min(1).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateCostCenterSchema = createCostCenterSchema.partial();

export type CreateCostCenterInput = z.infer<typeof createCostCenterSchema>;
export type UpdateCostCenterInput = z.infer<typeof updateCostCenterSchema>;
