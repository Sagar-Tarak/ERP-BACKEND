import { z } from "zod";
const amount = z
  .string()
  .trim()
  .regex(
    /^\d{1,12}(?:\.\d{1,6})?$/,
    "Use a positive rate with at most 6 decimal places",
  )
  .refine((value) => /[1-9]/.test(value), "Rate must be greater than zero");
const base = z.object({
  fromCurrencyId: z.string().trim().min(1),
  toCurrencyId: z.string().trim().min(1),
  rate: amount,
  effectiveDate: z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`)),
  isActive: z.boolean().default(true),
});
export const createExchangeRateSchema = base.refine(
  (value) => value.fromCurrencyId !== value.toCurrencyId,
  { path: ["toCurrencyId"], message: "Currencies must differ" },
);
export const updateExchangeRateSchema = base.partial();
export type CreateExchangeRateInput = z.infer<typeof createExchangeRateSchema>;
export type UpdateExchangeRateInput = z.infer<typeof updateExchangeRateSchema>;
