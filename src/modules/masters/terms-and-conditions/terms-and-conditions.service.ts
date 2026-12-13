import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { prisma } from "../../../db/prisma";
import { termsQueryConfig } from "./terms-and-conditions.query.config";
import type {
  CreateTermsInput,
  UpdateTermsInput,
} from "./terms-and-conditions.schema";

export async function listTerms(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(termsQueryConfig, companyId, query);
}

export async function lookupTerms(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("termsAndConditions", companyId, query, {
    select: { id: true, title: true, code: true, documentType: true },
    searchFields: ["title", "code"],
    orderBy: { title: "asc" },
  });
}

export async function getTermsById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "termsAndConditions",
    id,
    companyId,
    "Terms and conditions",
  );
  return serializeRow(record);
}

export async function createTerms(companyId: string, data: CreateTermsInput) {
  await assertUniqueInCompany(
    "termsAndConditions",
    companyId,
    "title",
    { equals: data.title, mode: "insensitive" },
    undefined,
    "Terms title",
  );
  const code = await generateNextCode(companyId, "TERMS");

  return prisma.termsAndConditions.create({
    data: { id: crypto.randomUUID(), companyId, code, ...data },
  });
}

export async function updateTerms(
  companyId: string,
  id: string,
  data: UpdateTermsInput,
) {
  await findTenantRecordOrThrow(
    "termsAndConditions",
    id,
    companyId,
    "Terms and conditions",
  );
  if (data.title !== undefined) {
    await assertUniqueInCompany(
      "termsAndConditions",
      companyId,
      "title",
      { equals: data.title, mode: "insensitive" },
      id,
      "Terms title",
    );
  }

  return prisma.termsAndConditions.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteTerms(companyId: string, id: string) {
  return softDeleteTenantRecord(
    "termsAndConditions",
    id,
    companyId,
    "Terms and conditions",
    { extraData: { updatedAt: new Date() } },
  );
}
