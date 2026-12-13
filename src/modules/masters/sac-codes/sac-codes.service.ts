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
import { sacCodesQueryConfig } from "./sac-codes.query.config";
import type {
  CreateSacCodeInput,
  UpdateSacCodeInput,
} from "./sac-codes.schema";

export async function listSacCodes(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(sacCodesQueryConfig, companyId, query);
}

export async function lookupSacCodes(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("sacCodes", companyId, query, {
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

export async function getSacCodeById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "sacCodes",
    id,
    companyId,
    "SAC code",
  );
  return serializeRow(record);
}

export async function createSacCode(
  companyId: string,
  data: CreateSacCodeInput,
  executor: DbExecutor = prisma,
) {
  await assertUniqueInCompany(
    "sacCodes",
    companyId,
    "code",
    data.code,
    undefined,
    "SAC code",
    executor,
  );
  const rates = splitGstRate(data.gstRate);

  const created = await executor.sacCodes.create({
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

export async function updateSacCode(
  companyId: string,
  id: string,
  data: UpdateSacCodeInput,
  executor: DbExecutor = prisma,
) {
  await findTenantRecordOrThrow(
    "sacCodes",
    id,
    companyId,
    "SAC code",
    executor,
  );
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "sacCodes",
      companyId,
      "code",
      data.code,
      id,
      "SAC code",
      executor,
    );
  }
  const rates = data.gstRate !== undefined ? splitGstRate(data.gstRate) : {};

  const updated = await executor.sacCodes.update({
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

export async function deleteSacCode(companyId: string, id: string) {
  return softDeleteTenantRecord("sacCodes", id, companyId, "SAC code", {
    extraData: { updatedAt: new Date() },
  });
}
