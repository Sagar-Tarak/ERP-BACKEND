import { z } from "zod";
export const createCurrencySchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a three-letter currency code"),
  name: z.string().trim().min(1).max(150),
  symbol: z.string().trim().min(1).max(20),
  decimalPlaces: z.number().int().min(0).max(6).default(2),
  isActive: z.boolean().default(true),
});
export const updateCurrencySchema = createCurrencySchema.partial();
export type CreateCurrencyInput = z.infer<typeof createCurrencySchema>;
export type UpdateCurrencyInput = z.infer<typeof updateCurrencySchema>;
