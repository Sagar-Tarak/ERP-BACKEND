import { prisma } from "../../db/prisma";
import type { DbExecutor } from "../engines/code-generator";
import { AppError } from "../http/errors";

export type TenantModel =
  | "accountGroups"
  | "bankAccounts"
  | "budgets"
  | "costCenters"
  | "departments"
  | "financialYears"
  | "itemCategories"
  | "items"
  | "ledgerAccounts"
  | "paymentTerms"
  | "suppliers"
  | "taxGroups"
  | "taxRates"
  | "unitsOfMeasure"
  | "warehouses";

const SOFT_DELETE_MODELS = new Set<TenantModel>([
  "accountGroups",
  "bankAccounts",
  "costCenters",
  "departments",
  "itemCategories",
  "items",
  "ledgerAccounts",
  "suppliers",
  "taxGroups",
  "taxRates",
  "paymentTerms",
  "unitsOfMeasure",
  "warehouses",
]);
const SYSTEM_PROTECTED_MODELS = new Set<TenantModel>([
  "accountGroups",
  "ledgerAccounts",
  "unitsOfMeasure",
]);

export async function softDeleteTenantRecord(
  model: TenantModel,
  id: string,
  companyId: string,
  label: string,
  options: { executor?: DbExecutor; extraData?: Record<string, unknown> } = {},
) {
  const executor = options.executor ?? prisma;
  const delegate = executor[model] as unknown as {
    findFirst(args: {
      where: Record<string, unknown>;
      select: Record<string, boolean>;
    }): Promise<Record<string, unknown> | null>;
    update(args: {
      where: { id: string };
      data: Record<string, unknown>;
    }): Promise<unknown>;
  };
  const row = await delegate.findFirst({
    where: {
      id,
      companyId,
      ...(SOFT_DELETE_MODELS.has(model) ? { deletedAt: null } : {}),
    },
    select: SYSTEM_PROTECTED_MODELS.has(model)
      ? { id: true, isSystem: true }
      : { id: true },
  });
  if (!row) throw AppError.notFound(`${label} not found`);
  if (row.isSystem === true)
    throw AppError.conflict(`System ${label.toLowerCase()} cannot be deleted`);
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
  const delegate = executor[model] as unknown as {
    findFirst(args: {
      where: Record<string, unknown>;
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  const row = await delegate.findFirst({
    where: {
      companyId,
      [field]: value,
      ...(SOFT_DELETE_MODELS.has(model) ? { deletedAt: null } : {}),
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (row) throw AppError.conflict(`${label} already exists`);
}

export async function clearDefaultFlag(
  model: TenantModel,
  companyId: string,
  tx: DbExecutor,
) {
  const delegate = tx[model] as unknown as {
    updateMany(args: {
      where: Record<string, unknown>;
      data: Record<string, boolean>;
    }): Promise<unknown>;
  };
  await delegate.updateMany({
    where: {
      companyId,
      ...(SOFT_DELETE_MODELS.has(model) ? { deletedAt: null } : {}),
    },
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
  const delegate = executor[model] as unknown as {
    findFirst(args: {
      where: Record<string, unknown>;
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  const row = await delegate.findFirst({
    where: {
      id,
      companyId,
      ...(SOFT_DELETE_MODELS.has(model) ? { deletedAt: null } : {}),
    },
    select: { id: true },
  });
  if (!row) throw AppError.notFound(`${label} not found`);
  return row;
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

  const where: Record<string, unknown> = { id, companyId: companyId };
  if (SOFT_DELETE_MODELS.has(model)) {
    where.deletedAt = null;
  }

  const delegate = executor[model] as unknown as {
    findFirst(args: {
      where: Record<string, unknown>;
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };

  const row = await delegate.findFirst({ where, select: { id: true } });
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

  const where: Record<string, unknown> = {
    id: { in: uniqueIds },
    companyId: companyId,
  };
  if (SOFT_DELETE_MODELS.has(model)) {
    where.deletedAt = null;
  }

  const delegate = executor[model] as unknown as {
    findMany(args: {
      where: Record<string, unknown>;
      select: { id: true };
    }): Promise<{ id: string }[]>;
  };

  const rows = await delegate.findMany({ where, select: { id: true } });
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
    where: {
      companyId: companyId,
      userId: userId,
      isActive: true,
    },
    select: { id: true },
  });

  if (!member) {
    throw AppError.badRequest(
      `${label} is not an active member of this company`,
    );
  }
}
