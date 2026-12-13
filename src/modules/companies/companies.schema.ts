import { z } from "zod";

export const companyRoleSchema = z.enum([
  "owner",
  "admin",
  "purchase_manager",
  "purchase_officer",
  "store_keeper",
  "accounts",
  "viewer",
]);

export const createCompanySchema = z.object({
  name: z.string().trim().min(1).max(150),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .toLowerCase()
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    ),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(30).optional(),
  website: z.string().trim().max(200).optional(),
  addressLine1: z.string().trim().max(200).optional(),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(10).default("IN"),
  postalCode: z.string().trim().max(20).optional(),
  taxNumber: z.string().trim().max(50).optional(),
  defaultCurrency: z.string().trim().min(3).max(10).default("INR"),
  timezone: z.string().trim().max(60).default("Asia/Kolkata"),
  fiscalYearStart: z
    .string()
    .trim()
    .regex(/^\d{2}-\d{2}$/, "Use MM-DD format, e.g. 04-01")
    .default("04-01"),
  dateFormat: z.string().trim().max(20).default("DD/MM/YYYY"),
});

export const updateCompanySchema = createCompanySchema
  .omit({ slug: true })
  .partial();

export const updateMemberSchema = z.object({
  revision: z.number().int().nonnegative(),
  role: companyRoleSchema.optional(),
  isActive: z.boolean().optional(),
});

export const createInvitationSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  role: companyRoleSchema.default("viewer"),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export const updateCompanyStatusSchema = z.object({
  isActive: z.boolean(),
});

export const createCompanyUserSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: companyRoleSchema.default("admin"),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;
export type UpdateCompanyStatusInput = z.infer<
  typeof updateCompanyStatusSchema
>;
export type CreateCompanyUserInput = z.infer<typeof createCompanyUserSchema>;
