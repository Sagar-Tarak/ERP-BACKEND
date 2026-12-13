import { z } from "zod";

export const createBranchSchema = z.object({
  name: z.string().trim().min(1).max(150),
  shortName: z.string().trim().max(100).optional(),
  panNo: z.string().trim().max(10).optional(),
  parentId: z.string().trim().min(1).nullable().optional(),
  gstin: z.string().trim().max(30).optional(),
  addressLine1: z.string().trim().max(200).optional(),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  stateId: z.string().trim().min(1).optional(),
  country: z.string().trim().min(2).max(10).default("IN"),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().optional(),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateBranchSchema = createBranchSchema.partial();

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
