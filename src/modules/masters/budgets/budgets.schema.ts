import { z } from "zod";

export const createBudgetSchema = z
  .object({
    departmentId: z.string().min(1).optional(),
    costCenterId: z.string().min(1).optional(),
    financialYear: z.string().trim().min(4).max(20),
    allocatedAmount: z.union([z.number().min(0), z.string().min(1)]),
    isActive: z.boolean().optional().default(true),
  })
  .refine((d) => Boolean(d.departmentId || d.costCenterId), {
    message: "Either departmentId or costCenterId is required",
  });

export const updateBudgetSchema = z.object({
  allocatedAmount: z.union([z.number().min(0), z.string().min(1)]).optional(),
  isActive: z.boolean().optional(),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
