import { z } from "zod";

export const accountNatureSchema = z.enum([
  "asset",
  "liability",
  "equity",
  "income",
  "expense",
]);

export const createAccountGroupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  nature: accountNatureSchema,
  standardBalanceType: z.enum(["debit", "credit"]).nullable().optional(),
  scheduleNumber: z.string().trim().max(50).optional(),
  parentId: z.string().min(1).nullable().optional(),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateAccountGroupSchema = createAccountGroupSchema
  .omit({ nature: true })
  .partial();

export type CreateAccountGroupInput = z.infer<typeof createAccountGroupSchema>;
export type UpdateAccountGroupInput = z.infer<typeof updateAccountGroupSchema>;
