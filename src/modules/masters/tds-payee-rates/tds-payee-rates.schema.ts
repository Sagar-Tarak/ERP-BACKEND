import { z } from "zod";
const percent = z
  .string()
  .trim()
  .regex(
    /^(?:\d{1,2}(?:\.\d{1,2})?|100(?:\.0{1,2})?)$/,
    "Rate must be between 0 and 100 with at most two decimal places",
  );
const date = z.iso
  .date()
  .transform((value) => new Date(`${value}T00:00:00.000Z`));
const base = z.object({
  tdsNatureId: z.string().trim().min(1),
  tdsPayeeCategoryId: z.string().trim().min(1),
  rate: percent,
  panMissingRate: percent,
  effectiveFrom: date,
  effectiveTo: date.nullable().optional(),
  isActive: z.boolean().default(true),
});
export const createTdsPayeeRateSchema = base.refine(
  (value) => !value.effectiveTo || value.effectiveTo >= value.effectiveFrom,
  { path: ["effectiveTo"], message: "End date must not precede start date" },
);
export const updateTdsPayeeRateSchema = base.partial();
export type CreateTdsPayeeRateInput = z.infer<typeof createTdsPayeeRateSchema>;
export type UpdateTdsPayeeRateInput = z.infer<typeof updateTdsPayeeRateSchema>;
