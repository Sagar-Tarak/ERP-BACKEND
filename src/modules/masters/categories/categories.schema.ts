import { z } from "zod";
import { Prisma } from "../../../generated/prisma/client";

const price = z
  .string()
  .trim()
  .min(1)
  .refine((value) => {
    try {
      const amount = new Prisma.Decimal(value);
      return amount.isFinite() && amount.gte(0);
    } catch {
      return false;
    }
  }, "Must be a non-negative decimal");

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(30).toUpperCase().optional(),
  parentId: z.string().min(1).nullable().optional(),
  description: z.string().trim().max(300).optional(),
  itemType: z.enum(["product", "service", "asset"]).nullable().optional(),
  minEstimatedPrice: price.nullable().optional(),
  maxEstimatedPrice: price.nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
