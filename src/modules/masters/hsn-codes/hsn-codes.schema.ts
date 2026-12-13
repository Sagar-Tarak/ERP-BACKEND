import { z } from "zod";

const gstRateSchema = z
  .union([z.number().min(0).max(100), z.string().trim().min(1)])
  .refine((v) => {
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 && num <= 100;
  }, "GST rate must be between 0 and 100");

export const createHsnCodeSchema = z.object({
  code: z.string().trim().min(1).max(20),
  description: z.string().trim().min(1).max(1500),
  gstRate: gstRateSchema,
  isActive: z.boolean().default(true),
});

export const updateHsnCodeSchema = createHsnCodeSchema.partial();

export type CreateHsnCodeInput = z.infer<typeof createHsnCodeSchema>;
export type UpdateHsnCodeInput = z.infer<typeof updateHsnCodeSchema>;
