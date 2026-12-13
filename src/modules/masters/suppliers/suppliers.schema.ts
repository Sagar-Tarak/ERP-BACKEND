import { z } from "zod";

const numericInput = z.union([z.number().min(0), z.string().min(1)]);

export const supplierContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(30).optional(),
  designation: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  isPrimary: z.boolean().optional().default(false),
});

export const supplierAddressSchema = z.object({
  type: z.enum(["billing", "shipping", "both"]).default("both"),
  addressLine1: z.string().trim().min(1).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  isDefault: z.boolean().optional().default(false),
});

export const createSupplierSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(30).optional(),
  website: z.string().trim().max(200).optional(),
  taxNumber: z.string().trim().max(50).optional(),
  panNumber: z.string().trim().max(10).optional(),
  tanNumber: z.string().trim().max(10).optional(),
  taxRegType: z
    .enum(["regular", "composition", "unregistered", "sez", "overseas"])
    .nullable()
    .optional(),
  vendorCategory: z
    .enum([
      "manufacturer",
      "trader",
      "distributor",
      "service_provider",
      "importer",
    ])
    .nullable()
    .optional(),
  stateId: z.string().min(1).nullable().optional(),
  isMsme: z.boolean().default(false),
  msmeRegistrationNo: z.string().trim().max(50).optional(),
  isTdsApplicable: z.boolean().default(false),
  paymentTermsId: z.string().min(1).nullable().optional(),
  payableAccountId: z.string().min(1).nullable().optional(),
  paymentTerms: z.string().trim().max(50).optional().default("NET30"),
  creditLimit: numericInput.optional(),
  status: z.enum(["active", "inactive", "blacklisted"]).default("active"),
  blacklistReason: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  contacts: z.array(supplierContactSchema).optional(),
  addresses: z.array(supplierAddressSchema).optional(),
});

export const updateSupplierSchema = createSupplierSchema
  .omit({ contacts: true, addresses: true })
  .partial();

export const upsertSupplierItemSchema = z.object({
  itemId: z.string().min(1),
  supplierItemCode: z.string().trim().max(60).optional(),
  supplierItemName: z.string().trim().max(200).optional(),
  lastPrice: numericInput.optional(),
  minOrderQuantity: numericInput.optional(),
  leadTimeDays: z.number().int().min(0).optional(),
  isPreferred: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export type SupplierContactInput = z.infer<typeof supplierContactSchema>;
export type SupplierAddressInput = z.infer<typeof supplierAddressSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type UpsertSupplierItemInput = z.infer<typeof upsertSupplierItemSchema>;
