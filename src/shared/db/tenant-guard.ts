import { and, eq, inArray, isNull } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "../../db";
import { companyUsers } from "../../db/schema/tenants";
import type { DbExecutor } from "../engines/code-generator";
import { AppError } from "../http/errors";

type TenantTable = PgTable & {
  id: AnyPgColumn;
  companyId: AnyPgColumn;
  deletedAt?: AnyPgColumn;
};

/**
 * Verifies that a single referenced record exists and belongs to `companyId`.
 * Skips check when `id` is null or undefined.
 */
export async function assertBelongsToCompany(
  table: TenantTable,
  id: string | null | undefined,
  companyId: string,
  label: string,
  executor: DbExecutor = db
) {
  if (!id) return;

  const conditions = [eq(table.id, id), eq(table.companyId, companyId)];
  if (table.deletedAt) {
    conditions.push(isNull(table.deletedAt));
  }

  const [row] = await executor
    .select({ id: table.id })
    .from(table)
    .where(and(...conditions))
    .limit(1);

  if (!row) {
    throw AppError.badRequest(`${label} does not exist in this company`);
  }
}

/**
 * Verifies that all referenced IDs exist and belong to `companyId`.
 */
export async function assertAllBelongToCompany(
  table: TenantTable,
  ids: string[],
  companyId: string,
  label: string,
  executor: DbExecutor = db
) {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return;

  const conditions = [
    inArray(table.id, uniqueIds),
    eq(table.companyId, companyId),
  ];
  if (table.deletedAt) {
    conditions.push(isNull(table.deletedAt));
  }

  const rows = await executor
    .select({ id: table.id })
    .from(table)
    .where(and(...conditions));

  if (rows.length !== uniqueIds.length) {
    throw AppError.badRequest(
      `One or more ${label} records do not exist in this company`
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
  executor: DbExecutor = db
) {
  if (!userId) return;

  const [member] = await executor
    .select({ id: companyUsers.id })
    .from(companyUsers)
    .where(
      and(
        eq(companyUsers.companyId, companyId),
        eq(companyUsers.userId, userId),
        eq(companyUsers.isActive, true)
      )
    )
    .limit(1);

  if (!member) {
    throw AppError.badRequest(`${label} is not an active member of this company`);
  }
}
