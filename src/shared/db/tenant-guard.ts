import { prisma } from "../../db/prisma";
import type { DbExecutor } from "../engines/code-generator";
import { AppError } from "../http/errors";

export type TenantModel =
  | "accountGroups"
  | "bankAccounts"
  | "branches"
  | "brands"
  | "budgets"
  | "costCenters"
  | "currencies"
  | "departments"
  | "exchangeRates"
  | "financialYears"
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

const SOFT_DELETE_MODELS = new Set<TenantModel>([
  "accountGroups",
  "bankAccounts",
  "branches",
  "brands",
  "costCenters",
  "currencies",
  "departments",
  "exchangeRates",
  "hsnCodes",
  "itemCategories",
  "items",
  "ledgerAccounts",
  "reasons",
  "sacCodes",
  "states",
  "storageLocations",
  "suppliers",
  "taxGroups",
  "taxSections",
  "tdsPayeeCategories",
  "tdsNatures",
  "tdsPayeeRates",
  "taxRates",
  "termsAndConditions",
  "paymentTerms",
  "unitsOfMeasure",
  "warehouses",
]);

const SYSTEM_PROTECTED_MODELS = new Set<TenantModel>([
  "accountGroups",
  "ledgerAccounts",
  "unitsOfMeasure",
]);

type ModelDelegate = {
  findFirst(args: {
    where: Record<string, unknown>;
    select?: Record<string, boolean>;
  }): Promise<Record<string, unknown> | null>;
  findMany(args: {
    where: Record<string, unknown>;
    select: Record<string, boolean>;
  }): Promise<{ id: string }[]>;
  update(args: {
    where: { id: string };
    data: Record<string, unknown>;
  }): Promise<unknown>;
  updateMany(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Promise<unknown>;
};

function getDelegate(executor: DbExecutor, model: TenantModel): ModelDelegate {
  return executor[model] as unknown as ModelDelegate;
}

function tenantWhere(
  model: TenantModel,
  companyId: string,
  extra: Record<string, unknown> = {},
) {
  return {
    companyId,
    ...(SOFT_DELETE_MODELS.has(model) ? { deletedAt: null } : {}),
    ...extra,
  };
}

export async function softDeleteTenantRecord(
  model: TenantModel,
  id: string,
  companyId: string,
  label: string,
  options: { executor?: DbExecutor; extraData?: Record<string, unknown> } = {},
) {
  const delegate = getDelegate(options.executor ?? prisma, model);
  const row = await delegate.findFirst({
    where: tenantWhere(model, companyId, { id }),
    select: SYSTEM_PROTECTED_MODELS.has(model)
      ? { id: true, isSystem: true }
      : { id: true },
  });
  if (!row) throw AppError.notFound(`${label} not found`);
  if (row.isSystem === true) {
    throw AppError.conflict(`System ${label.toLowerCase()} cannot be deleted`);
  }
  return delegate.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, ...options.extraData },
  });
}

export async function assertUniqueInCompany(
  model: TenantModel,
  companyId: string,
  field: string,
  value: unknown,
  excludeId?: string,
  label = field,
  executor: DbExecutor = prisma,
) {
  const row = await getDelegate(executor, model).findFirst({
    where: tenantWhere(model, companyId, {
      [field]: value,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    }),
    select: { id: true },
  });
  if (row) throw AppError.conflict(`${label} already exists`);
}

export async function clearDefaultFlag(
  model: TenantModel,
  companyId: string,
  tx: DbExecutor,
) {
  await getDelegate(tx, model).updateMany({
    where: tenantWhere(model, companyId),
    data: { isDefault: false },
  });
}

/** Resolve a tenant-owned row without exposing records from another company. */
export async function findTenantRecordOrThrow(
  model: TenantModel,
  id: string,
  companyId: string,
  label: string,
  executor: DbExecutor = prisma,
): Promise<{ id: string }> {
  const row = await getDelegate(executor, model).findFirst({
    where: tenantWhere(model, companyId, { id }),
    select: { id: true },
  });
  if (!row) throw AppError.notFound(`${label} not found`);
  return row as { id: string };
}

/**
 * Verifies that a single referenced record exists and belongs to `companyId`.
 * Skips check when `id` is null or undefined.
 */
export async function assertBelongsToCompany(
  model: TenantModel,
  id: string | null | undefined,
  companyId: string,
  label: string,
  executor: DbExecutor = prisma,
) {
  if (!id) return;
  const row = await getDelegate(executor, model).findFirst({
    where: tenantWhere(model, companyId, { id }),
    select: { id: true },
  });
  if (!row) {
    throw AppError.badRequest(`${label} does not exist in this company`);
  }
}

/**
 * Verifies that all referenced IDs exist and belong to `companyId`.
 */
export async function assertAllBelongToCompany(
  model: TenantModel,
  ids: string[],
  companyId: string,
  label: string,
  executor: DbExecutor = prisma,
) {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return;

  const rows = await getDelegate(executor, model).findMany({
    where: tenantWhere(model, companyId, { id: { in: uniqueIds } }),
    select: { id: true },
  });
  if (rows.length !== uniqueIds.length) {
    throw AppError.badRequest(
      `One or more ${label} records do not exist in this company`,
    );
  }
}

/**
 * Verifies that a userId is an active member of `companyId`.
 */
export async function assertUserInCompany(
  userId: string | null | undefined,
  companyId: string,
  label = "User",
  executor: DbExecutor = prisma,
) {
  if (!userId) return;

  const member = await executor.companyUsers.findFirst({
    where: { companyId, userId, isActive: true },
    select: { id: true },
  });
  if (!member) {
    throw AppError.badRequest(
      `${label} is not an active member of this company`,
    );
  }
}
