import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import type { DbExecutor } from "../../../shared/engines/code-generator";
import { splitGstRate } from "../gst-split";
import { hsnCodesQueryConfig } from "./hsn-codes.query.config";
import type {
  CreateHsnCodeInput,
  UpdateHsnCodeInput,
} from "./hsn-codes.schema";

export async function listHsnCodes(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(hsnCodesQueryConfig, companyId, query);
}

export async function lookupHsnCodes(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("hsnCodes", companyId, query, {
    select: {
      id: true,
      code: true,
      description: true,
      gstRate: true,
      cgstRate: true,
      sgstRate: true,
      igstRate: true,
    },
    searchFields: ["code", "description"],
    orderBy: { code: "asc" },
  });
}

export async function getHsnCodeById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "hsnCodes",
    id,
    companyId,
    "HSN code",
  );
  return serializeRow(record);
}

export async function createHsnCode(
  companyId: string,
  data: CreateHsnCodeInput,
  executor: DbExecutor = prisma,
) {
  await assertUniqueInCompany(
    "hsnCodes",
    companyId,
    "code",
    data.code,
    undefined,
    "HSN code",
    executor,
  );
  const rates = splitGstRate(data.gstRate);

  const created = await executor.hsnCodes.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      code: data.code,
      description: data.description,
      isActive: data.isActive,
      ...rates,
    },
  });
  return serializeRow(created);
}

export async function updateHsnCode(
  companyId: string,
  id: string,
  data: UpdateHsnCodeInput,
  executor: DbExecutor = prisma,
) {
  await findTenantRecordOrThrow(
    "hsnCodes",
    id,
    companyId,
    "HSN code",
    executor,
  );
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "hsnCodes",
      companyId,
      "code",
      data.code,
      id,
      "HSN code",
      executor,
    );
  }
  const rates = data.gstRate !== undefined ? splitGstRate(data.gstRate) : {};

  const updated = await executor.hsnCodes.update({
    where: { id },
    data: {
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...rates,
      updatedAt: new Date(),
    },
  });
  return serializeRow(updated);
}

export async function deleteHsnCode(companyId: string, id: string) {
  return softDeleteTenantRecord("hsnCodes", id, companyId, "HSN code", {
    extraData: { updatedAt: new Date() },
  });
}
