import { z } from "zod";

const numericInput = z.union([z.number().min(0), z.string().min(1)]);

export const createLedgerSchema = z.object({
  name: z.string().trim().min(1).max(150),
  shortName: z.string().trim().max(100).optional(),
  isBlocked: z.boolean().default(false),
  costCenterRequired: z.boolean().default(false),
  groupId: z.string().min(1),
  openingBalance: numericInput.optional().default("0"),
  openingBalanceType: z.enum(["debit", "credit"]).optional().default("debit"),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateLedgerSchema = createLedgerSchema.partial();

export type CreateLedgerInput = z.infer<typeof createLedgerSchema>;
export type UpdateLedgerInput = z.infer<typeof updateLedgerSchema>;
