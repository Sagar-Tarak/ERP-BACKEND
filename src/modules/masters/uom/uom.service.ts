import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow, serializeRows } from "../../../shared/db/serialize";
import type { DbExecutor } from "../../../shared/engines/code-generator";
import {
  assertAllBelongToCompany,
  assertUniqueInCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { uomQueryConfig } from "./uom.query.config";
import type {
  CreateConversionInput,
  CreateUomInput,
  UpdateUomInput,
} from "./uom.schema";

export async function listUoms(
  companyId: string,
  query: Record<string, unknown>,
  executor: DbExecutor = prisma,
) {
  const { rows } = await executeQuery(uomQueryConfig, companyId, query, {
    executor,
  });
  return rows;
}

export async function lookupUoms(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("unitsOfMeasure", companyId, query, {
    select: { id: true, name: true, abbreviation: true, type: true },
    searchFields: ["name", "abbreviation"],
  });
}

export async function getUomById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "unitsOfMeasure",
    id,
    companyId,
    "Unit of measure",
  );
  return serializeRow(record);
}

export async function createUom(
  companyId: string,
  data: CreateUomInput,
  executor: DbExecutor = prisma,
) {
  await assertUniqueInCompany(
    "unitsOfMeasure",
    companyId,
    "abbreviation",
    data.abbreviation,
    undefined,
    `UOM '${data.abbreviation}'`,
    executor,
  );

  return executor.unitsOfMeasure.create({
    data: { id: crypto.randomUUID(), companyId, ...data },
  });
}

export async function updateUom(
  companyId: string,
  id: string,
  data: UpdateUomInput,
  executor: DbExecutor = prisma,
) {
  await findTenantRecordOrThrow(
    "unitsOfMeasure",
    id,
    companyId,
    "UOM",
    executor,
  );
  if (data.abbreviation !== undefined) {
    await assertUniqueInCompany(
      "unitsOfMeasure",
      companyId,
      "abbreviation",
      data.abbreviation,
      id,
      `UOM '${data.abbreviation}'`,
      executor,
    );
  }

  return executor.unitsOfMeasure.update({
    where: { id },
    data,
  });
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
  return executor.unitsOfMeasure.update({
    where: { id },
    data: { isActive: false },
  });
}

export async function listUomConversions(companyId: string) {
  const rows = await prisma.uomConversions.findMany({ where: { companyId } });
  return serializeRows(rows);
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
        companyId,
        fromUomId: data.fromUomId,
        toUomId: data.toUomId,
      },
    },
    create: {
      id: crypto.randomUUID(),
      companyId,
      fromUomId: data.fromUomId,
      toUomId: data.toUomId,
      conversionFactor: factor,
    },
    update: { conversionFactor: factor },
  });

  return serializeRow(created);
}

export async function deleteUomConversion(companyId: string, id: string) {
  const existing = await prisma.uomConversions.findFirst({
    where: { id, companyId },
  });
  if (!existing) throw AppError.notFound("Conversion not found");

  const deleted = await prisma.uomConversions.delete({ where: { id } });
  return serializeRow(deleted);
}
