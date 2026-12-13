import { z } from "zod";

export const codeModuleSchema = z.enum([
  "PR",
  "RFQ",
  "PO",
  "GRN",
  "INV",
  "PAY",
  "RET",
  "ITEM",
  "SUPPLIER",
  "WAREHOUSE",
  "DEPARTMENT",
  "COST_CENTER",
  "BRANCH",
  "TERMS",
  "REASON",
  "ACCOUNT_GROUP",
  "LEDGER",
  "BANK_ACCOUNT",
  "JV",
  "PV",
  "PUV",
  "DN",
  "RV",
  "CV",
]);

export const codeConfigBodySchema = z.object({
  prefix: z.string().trim().min(1).max(20),
  suffix: z.string().trim().max(20).optional().default(""),
  separator: z.enum(["-", "/", "_", ""]).optional().default("-"),
  dateFormat: z.enum(["none", "YYYY", "YY", "YYYY-YY", "YYYYMM", "YYMM"]),
  resetFrequency: z.enum(["never", "yearly", "monthly"]),
  paddingLength: z.number().int().min(1).max(10).default(5),
  startNumber: z.number().int().min(1).max(99999999).default(1),
  isActive: z.boolean().optional().default(true),
});

export const bulkCodeConfigSchema = z.object({
  items: z
    .array(
      codeConfigBodySchema.extend({
        module: codeModuleSchema,
      }),
    )
    .min(1),
});

export const setSequenceSchema = z.object({
  lastNumber: z.number().int().min(0).max(99999999),
});

export type CodeConfigInput = z.infer<typeof codeConfigBodySchema>;
export type BulkCodeConfigInput = z.infer<typeof bulkCodeConfigSchema>;
export type SetSequenceInput = z.infer<typeof setSequenceSchema>;
