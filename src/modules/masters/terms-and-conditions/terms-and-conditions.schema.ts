import { z } from "zod";

export const createTermsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  documentType: z
    .enum(["PR", "RFQ", "PO", "GRN", "INV", "GENERAL"])
    .default("GENERAL"),
  content: z.string().trim().min(1).max(10000),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateTermsSchema = createTermsSchema.partial();

export type CreateTermsInput = z.infer<typeof createTermsSchema>;
export type UpdateTermsInput = z.infer<typeof updateTermsSchema>;
