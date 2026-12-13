import { z } from "zod";
const threshold = z
  .string()
  .trim()
  .regex(
    /^\d{1,11}(?:\.\d{1,4})?$/,
    "Enter a non-negative amount with at most 4 decimal places",
  );
export const createTdsNatureSchema = z.object({
  code: z.string().trim().min(1).max(30).toUpperCase(),
  name: z.string().trim().min(1).max(150),
  taxSectionId: z.string().trim().min(1),
  thresholdAmount: threshold.default("0"),
  isActive: z.boolean().default(true),
});
export const updateTdsNatureSchema = createTdsNatureSchema.partial();
export type CreateTdsNatureInput = z.infer<typeof createTdsNatureSchema>;
export type UpdateTdsNatureInput = z.infer<typeof updateTdsNatureSchema>;
