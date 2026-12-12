import { prisma } from "../../../db/prisma";
import type {
  unitsOfMeasure,
  uomConversions,
} from "../../../generated/prisma/client";
import { executeQuery } from "../../../shared/db/query-engine";
import type { DbExecutor } from "../../../shared/engines/code-generator";
import {
  assertAllBelongToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateConversionInput,
  CreateUomInput,
  UpdateUomInput,
} from "./uom.schema";
import { uomQueryConfig } from "./uom.query.config";

function mapUom(row: unitsOfMeasure) {
  return {
    id: row.id,
    companyId: row.companyId,
    name: row.name,
    abbreviation: row.abbreviation,
    type: row.type,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

function mapConversion(row: uomConversions) {
  return {
    id: row.id,
    companyId: row.companyId,
    fromUomId: row.fromUomId,
    toUomId: row.toUomId,
    conversionFactor: row.conversionFactor.toString(),
    createdAt: row.createdAt,
  };
}

export async function listUoms(
  companyId: string,
  filters: {
    search?: string;
    activeOnly?: boolean;
    pagination?: { skip?: number; take?: number };
  },
  executor: DbExecutor = prisma,
) {
  const take = filters.pagination?.take ?? 20;
  const skip = filters.pagination?.skip ?? 0;
  const result = await executeQuery<unitsOfMeasure>(
    uomQueryConfig,
    companyId,
    {
      search: filters.search,
      isActive: filters.activeOnly ? "true" : undefined,
      page: Math.floor(skip / take) + 1,
      limit: take,
    },
    { executor },
  );
  return result.rows.map(mapUom);
}

export async function createUom(
  companyId: string,
  data: CreateUomInput,
  executor: DbExecutor = prisma,
) {
  const existing = await executor.unitsOfMeasure.findFirst({
    where: { companyId, abbreviation: data.abbreviation, deletedAt: null },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(`UOM '${data.abbreviation}' already exists`);
  }

  const created = await executor.unitsOfMeasure.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      name: data.name,
      abbreviation: data.abbreviation,
      type: data.type,
      isActive: data.isActive,
    },
  });

  return mapUom(created);
}

export async function updateUom(
  companyId: string,
  id: string,
  data: UpdateUomInput,
  executor: DbExecutor = prisma,
) {
  if (data.abbreviation !== undefined) {
    const duplicate = await executor.unitsOfMeasure.findFirst({
      where: {
        companyId: companyId,
        deletedAt: null,
        abbreviation: data.abbreviation,
        id: { not: id },
      },
      select: { id: true },
    });
    if (duplicate) throw AppError.conflict("UOM abbreviation already exists");
  }

  await findTenantRecordOrThrow(
    "unitsOfMeasure",
    id,
    companyId,
    "UOM",
    executor,
  );

  const updated = await executor.unitsOfMeasure.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.abbreviation !== undefined
        ? { abbreviation: data.abbreviation }
        : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  });

  return mapUom(updated);
}

export async function deactivateUom(
  companyId: string,
  id: string,
  executor: DbExecutor = prisma,
) {
  await findTenantRecordOrThrow(
    "unitsOfMeasure",
    id,
    companyId,
    "UOM",
    executor,
  );

  const updated = await executor.unitsOfMeasure.update({
    where: { id },
    data: { isActive: false },
  });

  return mapUom(updated);
}

export async function listUomConversions(companyId: string) {
  const rows = await prisma.uomConversions.findMany({
    where: { companyId: companyId },
  });
  return rows.map(mapConversion);
}

export async function upsertUomConversion(
  companyId: string,
  data: CreateConversionInput,
) {
  await assertAllBelongToCompany(
    "unitsOfMeasure",
    [data.fromUomId, data.toUomId],
    companyId,
    "UOM",
  );

  const factor = String(data.conversionFactor);

  const created = await prisma.uomConversions.upsert({
    where: {
      companyId_fromUomId_toUomId: {
        companyId: companyId,
        fromUomId: data.fromUomId,
        toUomId: data.toUomId,
      },
    },
    create: {
      id: crypto.randomUUID(),
      companyId: companyId,
      fromUomId: data.fromUomId,
      toUomId: data.toUomId,
      conversionFactor: factor,
    },
    update: {
      conversionFactor: factor,
    },
  });

  return mapConversion(created);
}

export async function deleteUomConversion(companyId: string, id: string) {
  const existing = await prisma.uomConversions.findFirst({
    where: { id, companyId: companyId },
  });
  if (!existing) throw AppError.notFound("UOM conversion not found");

  const deleted = await prisma.uomConversions.delete({
    where: { id },
  });

  return mapConversion(deleted);
}
