import { z } from "zod";

export const createBankAccountSchema = z.object({
  accountName: z.string().trim().min(1).max(150),
  bankName: z.string().trim().min(1).max(150),
  accountNumber: z.string().trim().min(4).max(40),
  ifscCode: z.string().trim().max(20).optional(),
  swiftCode: z.string().trim().max(20).optional(),
  branch: z.string().trim().max(120).optional(),
  bsrCode: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  ledgerAccountId: z.string().min(1),
  isDefault: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateBankAccountSchema = createBankAccountSchema.partial();

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;
export type UpdateBankAccountInput = z.infer<typeof updateBankAccountSchema>;
