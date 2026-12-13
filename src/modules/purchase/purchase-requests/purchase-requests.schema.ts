import { z } from "zod";

const nonEmptyId = z.string().trim().min(1);
const decimalField = (label: string, allowZero: boolean) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine(
      (v) =>
        /^\d+(?:\.\d{1,4})?$/.test(v) &&
        (allowZero ? Number(v) >= 0 : Number(v) > 0),
      `${label} must be ${allowZero ? "non-negative" : "greater than zero"} (up to 4 decimals)`,
    );

export const prItemSchema = z.object({
  itemId: nonEmptyId.optional().nullable(),
  description: z.string().trim().min(1, "Description is required").max(500),
  quantity: decimalField("Quantity", false),
  uomId: nonEmptyId.optional().nullable(),
  estimatedUnitPrice: decimalField("Estimated unit price", true)
    .optional()
    .nullable(),
  requiredDate: z.coerce.date().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const createPurchaseRequestSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  departmentId: nonEmptyId.optional().nullable(),
  costCenterId: nonEmptyId.optional().nullable(),
  requiredDate: z.coerce.date().optional().nullable(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  notes: z.string().trim().max(2000).optional().nullable(),
  items: z.array(prItemSchema).min(1, "At least one line item is required"),
});

export const updatePurchaseRequestSchema =
  createPurchaseRequestSchema.partial();

export const rejectPurchaseRequestSchema = z.object({
  reason: z.string().trim().min(2, "Rejection reason is required").max(500),
});

export type PrItemInput = z.infer<typeof prItemSchema>;
export type CreatePurchaseRequestInput = z.infer<
  typeof createPurchaseRequestSchema
>;
export type UpdatePurchaseRequestInput = z.infer<
  typeof updatePurchaseRequestSchema
>;
export type RejectPurchaseRequestInput = z.infer<
  typeof rejectPurchaseRequestSchema
>;
