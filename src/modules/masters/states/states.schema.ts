import { z } from "zod";

export const createStateSchema = z.object({
  code: z.string().trim().min(1).max(20).toUpperCase(),
  name: z.string().trim().min(1).max(120),
  gstStateCode: z
    .string()
    .trim()
    .regex(/^\d{2}$/, "GST state code must be 2 digits")
    .optional(),
  country: z.string().trim().min(2).max(10).default("IN"),
  isActive: z.boolean().default(true),
});

export const updateStateSchema = createStateSchema.partial();

export type CreateStateInput = z.infer<typeof createStateSchema>;
export type UpdateStateInput = z.infer<typeof updateStateSchema>;
