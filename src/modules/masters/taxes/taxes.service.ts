import { prisma } from "../../../db/prisma";
import type {
  Prisma,
  taxGroups,
  taxRates,
} from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertAllBelongToCompany,
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateTaxGroupInput,
  CreateTaxRateInput,
  UpdateTaxRateInput,
} from "./taxes.schema";

function mapTaxRate(row: taxRates) {
  return {
    id: row.id,
    companyId: row.companyId,
    name: row.name,
    code: row.code,
    rate: row.rate.toString(),
    type: row.type,
    inputTaxAccountId: row.inputTaxAccountId,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export async function listTaxRates(
  companyId: string,
  filters: {
    search?: string;
    activeOnly?: boolean;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(filters.search, "name", "code");
  const where: Prisma.taxRatesWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(filters.activeOnly ? { isActive: true } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.taxRates.findMany({
    ...(filters.pagination ?? {}),
    where,
    orderBy: { name: "asc" },
  });
  return rows.map(mapTaxRate);
}

export async function createTaxRate(
  companyId: string,
  data: CreateTaxRateInput,
) {
  const existing = await prisma.taxRates.findFirst({
    where: {
      companyId: companyId,
      code: data.code,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(`Tax rate '${data.code}' already exists`);
  }

  await assertBelongsToCompany(
    "ledgerAccounts",
    data.inputTaxAccountId,
    companyId,
    "Input tax account",
  );

  const created = await prisma.taxRates.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      name: data.name,
      code: data.code,
      rate: String(data.rate),
      type: data.type,
      inputTaxAccountId: data.inputTaxAccountId ?? null,
      isActive: data.isActive,
    },
  });

  return mapTaxRate(created);
}

export async function updateTaxRate(
  companyId: string,
  id: string,
  data: UpdateTaxRateInput,
) {
  if (data.code !== undefined) {
    const duplicate = await prisma.taxRates.findFirst({
      where: {
        companyId: companyId,
        deletedAt: null,
        code: data.code,
        id: { not: id },
      },
      select: { id: true },
    });
    if (duplicate) throw AppError.conflict("Tax rate code already exists");
  }

  await assertBelongsToCompany(
    "ledgerAccounts",
    data.inputTaxAccountId,
    companyId,
    "Input tax account",
  );

  await findTenantRecordOrThrow("taxRates", id, companyId, "Tax rate");

  const updated = await prisma.taxRates.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.rate !== undefined ? { rate: String(data.rate) } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.inputTaxAccountId !== undefined
        ? { inputTaxAccountId: data.inputTaxAccountId }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return mapTaxRate(updated);
}

export async function deleteTaxRate(companyId: string, id: string) {
  await findTenantRecordOrThrow("taxRates", id, companyId, "Tax rate");

  const deleted = await prisma.taxRates.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return mapTaxRate(deleted);
}

export async function listTaxGroups(companyId: string) {
  const rows = await prisma.taxGroups.findMany({
    where: { companyId: companyId, deletedAt: null },
    orderBy: { name: "asc" },
  });
  return rows;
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

  const group = await prisma.$transaction(async (tx) => {
    const created = await tx.taxGroups.create({
      data: {
        id: groupId,
        companyId: companyId,
        name: data.name,
        isActive: data.isActive,
      },
    });

    await tx.taxGroupRates.createMany({
      data: data.taxRateIds.map((taxRateId) => ({
        id: crypto.randomUUID(),
        taxGroupId: groupId,
        taxRateId: taxRateId,
      })),
    });

    return created;
  });

  return group;
}

export async function deleteTaxGroup(companyId: string, id: string) {
  await findTenantRecordOrThrow("taxGroups", id, companyId, "Tax group");

  const deleted = await prisma.taxGroups.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });

  return deleted;
}
