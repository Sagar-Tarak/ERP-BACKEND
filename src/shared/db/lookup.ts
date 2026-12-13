import { z } from "zod";
import { prisma } from "../../db/prisma";
import { serializeRows } from "./serialize";

export const lookupQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  limit: z
    .string()
    .regex(/^\d+$/)
    .refine((value) => Number(value) >= 1 && Number(value) <= 50)
    .optional(),
});

export type LookupModel =
  | "accountGroups"
  | "bankAccounts"
  | "branches"
  | "brands"
  | "budgets"
  | "costCenters"
  | "currencies"
  | "departments"
  | "exchangeRates"
  | "hsnCodes"
  | "itemCategories"
  | "items"
  | "ledgerAccounts"
  | "paymentTerms"
  | "reasons"
  | "sacCodes"
  | "states"
  | "storageLocations"
  | "suppliers"
  | "taxGroups"
  | "taxSections"
  | "tdsPayeeCategories"
  | "tdsNatures"
  | "tdsPayeeRates"
  | "taxRates"
  | "termsAndConditions"
  | "unitsOfMeasure"
  | "warehouses";

type LookupDelegate = {
  findMany(args: {
    where: Record<string, unknown>;
    select: Record<string, boolean>;
    orderBy: Record<string, "asc" | "desc">;
    take: number;
  }): Promise<Record<string, unknown>[]>;
};

export interface LookupOptions {
  select: Record<string, boolean>;
  searchFields: string[];
  activeFilter?: Record<string, unknown>;
  softDelete?: boolean;
  orderBy?: Record<string, "asc" | "desc">;
  executor?: Record<string, unknown>;
}

/**
 * Executes a narrow, tenant-scoped, active-only lookup query for dropdowns.
 * Never exposes full entity records and always caps result size.
 */
export async function listTenantLookup(
  model: LookupModel,
  companyId: string,
  query: Record<string, unknown>,
  options: LookupOptions,
) {
  if (!companyId) throw new Error("companyId is required for lookup queries");

  const search = typeof query.search === "string" ? query.search.trim() : "";
  const take = query.limit ? Math.min(Number(query.limit), 50) : 25;
  const where: Record<string, unknown> = {
    companyId,
    ...(options.softDelete !== false ? { deletedAt: null } : {}),
    ...(options.activeFilter ?? { isActive: true }),
  };

  if (search && options.searchFields.length > 0) {
    where.OR = options.searchFields.map((field) => ({
      [field]: { contains: search, mode: "insensitive" },
    }));
  }

  const executor = options.executor ?? prisma;
  const delegate = executor[model] as unknown as LookupDelegate;
  const rows = await delegate.findMany({
    where,
    select: options.select,
    orderBy: options.orderBy ?? { name: "asc" },
    take,
  });

  return serializeRows(rows);
}
