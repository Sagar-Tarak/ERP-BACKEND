import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { taxGroupRates, taxGroups, taxRates } from "../../../db/schema/masters";
import { ledgerAccounts } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertAllBelongToCompany,
  assertBelongsToCompany,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateTaxGroupInput,
  CreateTaxRateInput,
  UpdateTaxRateInput,
} from "./taxes.schema";

export async function listTaxRates(
  companyId: string,
  filters: { search?: string; activeOnly?: boolean }
) {
  const conditions = [
    eq(taxRates.companyId, companyId),
    isNull(taxRates.deletedAt),
  ];
  if (filters.activeOnly) {
    conditions.push(eq(taxRates.isActive, true));
  }
  const searchFilter = buildSearchFilter(
    filters.search,
    taxRates.name,
    taxRates.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(taxRates)
    .where(and(...conditions))
    .orderBy(asc(taxRates.name));
}

export async function createTaxRate(
  companyId: string,
  data: CreateTaxRateInput
) {
  const [existing] = await db
    .select({ id: taxRates.id })
    .from(taxRates)
    .where(
      and(
        eq(taxRates.companyId, companyId),
        eq(taxRates.code, data.code),
        isNull(taxRates.deletedAt)
      )
    )
    .limit(1);

  if (existing) {
    throw AppError.conflict(`Tax rate '${data.code}' already exists`);
  }

  await assertBelongsToCompany(
    ledgerAccounts,
    data.inputTaxAccountId,
    companyId,
    "Input tax account"
  );

  const [created] = await db
    .insert(taxRates)
    .values({
      id: crypto.randomUUID(),
      companyId,
      name: data.name,
      code: data.code,
      rate: String(data.rate),
      type: data.type,
      inputTaxAccountId: data.inputTaxAccountId ?? null,
      isActive: data.isActive,
    })
    .returning();

  return created;
}

export async function updateTaxRate(
  companyId: string,
  id: string,
  data: UpdateTaxRateInput
) {
  await assertBelongsToCompany(
    ledgerAccounts,
    data.inputTaxAccountId,
    companyId,
    "Input tax account"
  );

  const [updated] = await db
    .update(taxRates)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.code !== undefined && { code: data.code }),
      ...(data.rate !== undefined && { rate: String(data.rate) }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.inputTaxAccountId !== undefined && {
        inputTaxAccountId: data.inputTaxAccountId,
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(taxRates.id, id),
        eq(taxRates.companyId, companyId),
        isNull(taxRates.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Tax rate not found");
  return updated;
}

export async function deleteTaxRate(companyId: string, id: string) {
  const [deleted] = await db
    .update(taxRates)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(taxRates.id, id),
        eq(taxRates.companyId, companyId),
        isNull(taxRates.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Tax rate not found");
  return deleted;
}

export async function listTaxGroups(companyId: string) {
  return db
    .select()
    .from(taxGroups)
    .where(and(eq(taxGroups.companyId, companyId), isNull(taxGroups.deletedAt)))
    .orderBy(asc(taxGroups.name));
}

export async function createTaxGroup(
  companyId: string,
  data: CreateTaxGroupInput
) {
  await assertAllBelongToCompany(
    taxRates,
    data.taxRateIds,
    companyId,
    "tax rate"
  );

  const groupId = crypto.randomUUID();

  return db.transaction(async (tx) => {
    const [group] = await tx
      .insert(taxGroups)
      .values({
        id: groupId,
        companyId,
        name: data.name,
        isActive: data.isActive,
      })
      .returning();

    await tx.insert(taxGroupRates).values(
      data.taxRateIds.map((taxRateId) => ({
        id: crypto.randomUUID(),
        taxGroupId: groupId,
        taxRateId,
      }))
    );

    return group;
  });
}

export async function deleteTaxGroup(companyId: string, id: string) {
  const [deleted] = await db
    .update(taxGroups)
    .set({ deletedAt: new Date(), isActive: false })
    .where(
      and(
        eq(taxGroups.id, id),
        eq(taxGroups.companyId, companyId),
        isNull(taxGroups.deletedAt)
      )
    )
    .returning();

  return deleted ?? null;
}
