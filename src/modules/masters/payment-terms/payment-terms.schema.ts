import { z } from "zod";

export const createPaymentTermSchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(100),
  days: z.number().int().min(0).max(3650).default(0),
  description: z.string().trim().max(300).optional(),
  isDefault: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updatePaymentTermSchema = createPaymentTermSchema.partial();

export type CreatePaymentTermInput = z.infer<typeof createPaymentTermSchema>;
export type UpdatePaymentTermInput = z.infer<typeof updatePaymentTermSchema>;
