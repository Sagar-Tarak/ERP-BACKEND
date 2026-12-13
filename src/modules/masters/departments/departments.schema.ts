import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  shortName: z.string().trim().max(100).optional(),
  parentId: z.string().trim().min(1).nullable().optional(),
  headUserId: z.string().min(1).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
