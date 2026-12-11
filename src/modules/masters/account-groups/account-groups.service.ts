import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { accountGroups } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type {
  CreateAccountGroupInput,
  UpdateAccountGroupInput,
} from "./account-groups.schema";

export async function listAccountGroups(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    nature?: "asset" | "liability" | "equity" | "income" | "expense";
    parentId?: string;
  }
) {
  const conditions = [
    eq(accountGroups.companyId, companyId),
    isNull(accountGroups.deletedAt),
  ];
  if (opts.activeOnly) conditions.push(eq(accountGroups.isActive, true));
  if (opts.nature) conditions.push(eq(accountGroups.nature, opts.nature));
  if (opts.parentId) conditions.push(eq(accountGroups.parentId, opts.parentId));

  const searchFilter = buildSearchFilter(
    opts.search,
    accountGroups.name,
    accountGroups.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(accountGroups)
    .where(and(...conditions))
    .orderBy(asc(accountGroups.code), asc(accountGroups.name));
}

export async function createAccountGroup(
  companyId: string,
  userId: string,
  data: CreateAccountGroupInput
) {
  await assertBelongsToCompany(
    accountGroups,
    data.parentId,
    companyId,
    "Parent account group"
  );

  return db.transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "ACCOUNT_GROUP", {
      executor: tx,
    });

    const [created] = await tx
      .insert(accountGroups)
      .values({
        id: crypto.randomUUID(),
        companyId,
        code,
        name: data.name,
        nature: data.nature,
        parentId: data.parentId ?? null,
        description: data.description,
        isActive: data.isActive,
        createdBy: userId,
      })
      .returning();

    return created;
  });
}

export async function updateAccountGroup(
  companyId: string,
  id: string,
  data: UpdateAccountGroupInput
) {
  if (data.parentId === id) {
    throw AppError.badRequest("An account group cannot be its own parent");
  }

  await assertBelongsToCompany(
    accountGroups,
    data.parentId,
    companyId,
    "Parent account group"
  );

  const [updated] = await db
    .update(accountGroups)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(accountGroups.id, id),
        eq(accountGroups.companyId, companyId),
        isNull(accountGroups.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Account group not found");
  return updated;
}

export async function deleteAccountGroup(companyId: string, id: string) {
  const [existing] = await db
    .select()
    .from(accountGroups)
    .where(
      and(
        eq(accountGroups.id, id),
        eq(accountGroups.companyId, companyId),
        isNull(accountGroups.deletedAt)
      )
    )
    .limit(1);

  if (!existing) throw AppError.notFound("Account group not found");
  if (existing.isSystem) {
    throw AppError.badRequest("System account groups cannot be deleted");
  }

  const [deleted] = await db
    .update(accountGroups)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(eq(accountGroups.id, id))
    .returning();

  return deleted;
}
