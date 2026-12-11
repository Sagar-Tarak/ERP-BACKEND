import { z } from "zod";

const numericInput = z.union([z.number().min(0), z.string().min(1)]);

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
  barcode: z.string().trim().max(80).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateItemSchema = createItemSchema.partial();

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
