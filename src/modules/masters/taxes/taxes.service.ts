import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertAllBelongToCompany,
  assertBelongsToCompany,
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { taxesQueryConfig } from "./taxes.query.config";
import type {
  CreateTaxGroupInput,
  CreateTaxRateInput,
  UpdateTaxRateInput,
} from "./taxes.schema";

export async function listTaxRates(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(taxesQueryConfig, companyId, query);
  return rows;
}

export async function lookupTaxRates(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("taxRates", companyId, query, {
    select: { id: true, name: true, code: true, rate: true, type: true },
    searchFields: ["name", "code"],
  });
}

export async function getTaxRateById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "taxRates",
    id,
    companyId,
    "Tax rate",
  );
  return serializeRow(record);
}

export async function lookupTaxGroups(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("taxGroups", companyId, query, {
    select: { id: true, name: true },
    searchFields: ["name"],
  });
}

export async function getTaxGroupById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "taxGroups",
    id,
    companyId,
    "Tax group",
  );
  return serializeRow(record);
}

export async function createTaxRate(
  companyId: string,
  data: CreateTaxRateInput,
) {
  await assertUniqueInCompany(
    "taxRates",
    companyId,
    "code",
    data.code,
    undefined,
    `Tax rate '${data.code}'`,
  );
  await assertBelongsToCompany(
    "ledgerAccounts",
    data.inputTaxAccountId,
    companyId,
    "Input tax account",
  );

  const created = await prisma.taxRates.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      name: data.name,
      code: data.code,
      rate: String(data.rate),
      type: data.type,
      inputTaxAccountId: data.inputTaxAccountId ?? null,
      isActive: data.isActive,
    },
  });

  return serializeRow(created);
}

export async function updateTaxRate(
  companyId: string,
  id: string,
  data: UpdateTaxRateInput,
) {
  await assertBelongsToCompany(
    "ledgerAccounts",
    data.inputTaxAccountId,
    companyId,
    "Input tax account",
  );
  await findTenantRecordOrThrow("taxRates", id, companyId, "Tax rate");
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "taxRates",
      companyId,
      "code",
      data.code,
      id,
      `Tax rate '${data.code}'`,
    );
  }

  const updated = await prisma.taxRates.update({
    where: { id },
    data: {
      ...data,
      ...(data.rate !== undefined ? { rate: String(data.rate) } : {}),
      updatedAt: new Date(),
    },
  });

  return serializeRow(updated);
}

export async function deleteTaxRate(companyId: string, id: string) {
  const deleted = await softDeleteTenantRecord(
    "taxRates",
    id,
    companyId,
    "Tax rate",
    { extraData: { updatedAt: new Date() } },
  );
  return serializeRow(deleted as Record<string, unknown>);
}

export async function listTaxGroups(companyId: string) {
  return prisma.taxGroups.findMany({
    where: { companyId, deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export async function createTaxGroup(
  companyId: string,
  data: CreateTaxGroupInput,
) {
  await assertAllBelongToCompany(
    "taxRates",
    data.taxRateIds,
    companyId,
    "tax rate",
  );

  const groupId = crypto.randomUUID();
  return runInTransaction(async (tx) => {
    const created = await tx.taxGroups.create({
      data: {
        id: groupId,
        companyId,
        name: data.name,
        isActive: data.isActive,
      },
    });

    await tx.taxGroupRates.createMany({
      data: data.taxRateIds.map((taxRateId) => ({
        id: crypto.randomUUID(),
        taxGroupId: groupId,
        taxRateId,
      })),
    });

    return created;
  });
}

export async function deleteTaxGroup(companyId: string, id: string) {
  return softDeleteTenantRecord("taxGroups", id, companyId, "Tax group");
}
