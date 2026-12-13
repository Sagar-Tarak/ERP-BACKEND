import { z } from "zod";
import { Prisma } from "../../../generated/prisma/client";

const numericInput = z.union([z.number().min(0), z.string().min(1)]);
const exactDecimal = z
  .union([z.string().trim().min(1), z.number().finite()])
  .refine((value) => {
    try {
      const decimal = new Prisma.Decimal(value);
      return decimal.isFinite() && decimal.gte(0);
    } catch {
      return false;
    }
  }, "Must be a non-negative decimal");
const positiveDecimal = exactDecimal.refine(
  (value) => new Prisma.Decimal(value).gt(0),
  "Must be greater than zero",
);

export const createItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional(),
  type: z.enum(["product", "service", "asset"]).default("product"),
  categoryId: z.string().min(1).nullable().optional(),
  uomId: z.string().min(1).nullable().optional(),
  taxRateId: z.string().min(1).nullable().optional(),
  taxGroupId: z.string().min(1).nullable().optional(),
  purchaseAccountId: z.string().min(1).nullable().optional(),
  standardPrice: numericInput.optional(),
  minOrderQuantity: numericInput.optional(),
  leadTimeDays: z.number().int().min(0).optional(),
  hsnCode: z.string().trim().max(30).optional(),
  hsnCodeId: z.string().min(1).nullable().optional(),
  sacCodeId: z.string().min(1).nullable().optional(),
  isSerialNumberRequired: z.boolean().default(false),
  qtyPerPackage: positiveDecimal.nullable().optional(),
  maxOrderQuantity: exactDecimal.nullable().optional(),
  reorderLevel: exactDecimal.nullable().optional(),
  barcode: z.string().trim().max(80).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateItemSchema = createItemSchema.partial();

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
