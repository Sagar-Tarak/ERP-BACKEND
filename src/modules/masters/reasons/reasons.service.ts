import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { reasonsQueryConfig } from "./reasons.query.config";
import type { CreateReasonInput, UpdateReasonInput } from "./reasons.schema";

export async function listReasons(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(reasonsQueryConfig, companyId, query);
}

export async function lookupReasons(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("reasons", companyId, query, {
    select: { id: true, name: true, code: true, category: true },
    searchFields: ["name", "code"],
  });
}

export async function getReasonById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "reasons",
    id,
    companyId,
    "Reason",
  );
  return serializeRow(record);
}

export async function createReason(companyId: string, data: CreateReasonInput) {
  await assertUniqueInCompany(
    "reasons",
    companyId,
    "name",
    { equals: data.name, mode: "insensitive" },
    undefined,
    "Reason name",
  );
  const code = await generateNextCode(companyId, "REASON");

  return prisma.reasons.create({
    data: { id: crypto.randomUUID(), companyId, code, ...data },
  });
}

export async function updateReason(
  companyId: string,
  id: string,
  data: UpdateReasonInput,
) {
  await findTenantRecordOrThrow("reasons", id, companyId, "Reason");
  if (data.name !== undefined) {
    await assertUniqueInCompany(
      "reasons",
      companyId,
      "name",
      { equals: data.name, mode: "insensitive" },
      id,
      "Reason name",
    );
  }

  return prisma.reasons.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteReason(companyId: string, id: string) {
  return softDeleteTenantRecord("reasons", id, companyId, "Reason", {
    extraData: { updatedAt: new Date() },
  });
}
