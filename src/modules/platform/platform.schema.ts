import { z } from "zod";

export const createPlanSchema = z.object({
  name: z.string().trim().min(1, "Plan name is required").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .toLowerCase()
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    ),
  description: z.string().trim().max(300).optional(),
  monthlyPrice: z.coerce.number().min(0).default(0),
  yearlyPrice: z.coerce.number().min(0).default(0),
  status: z.enum(["active", "inactive", "deprecated"]).default("active"),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isPublic: z.boolean().default(true),
});

export const updatePlanSchema = createPlanSchema.omit({ slug: true }).partial();

export const assignSubscriptionSchema = z.object({
  companyId: z.string().min(1),
  planId: z.string().min(1),
  status: z
    .enum(["trial", "active", "past_due", "cancelled", "expired"])
    .default("active"),
  periodDays: z.coerce.number().int().min(1).max(3650).default(30),
  reason: z.string().trim().max(300).optional(),
});

export const createFeatureSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .toLowerCase()
    .regex(
      /^[a-z0-9_]+$/,
      "Key can only contain lowercase letters, numbers, and underscores",
    ),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).optional(),
  category: z.enum(["purchase", "finance", "admin"]).default("purchase"),
  defaultValue: z.boolean().default(false),
});

export const upsertFeatureOverrideSchema = z.object({
  featureKey: z.string().min(1),
  isEnabled: z.boolean(),
  limitValue: z.coerce.number().int().min(0).nullable().optional(),
  reason: z.string().trim().max(300).optional(),
});

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type AssignSubscriptionInput = z.infer<typeof assignSubscriptionSchema>;
export type CreateFeatureInput = z.infer<typeof createFeatureSchema>;
export type UpsertFeatureOverrideInput = z.infer<
  typeof upsertFeatureOverrideSchema
>;
