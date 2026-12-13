import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  clearDefaultFlag,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { paymentTermsQueryConfig } from "./payment-terms.query.config";
import type {
  CreatePaymentTermInput,
  UpdatePaymentTermInput,
} from "./payment-terms.schema";

export async function listPaymentTerms(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(
    paymentTermsQueryConfig,
    companyId,
    query,
  );
  return rows;
}

export async function lookupPaymentTerms(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("paymentTerms", companyId, query, {
    select: { id: true, name: true, code: true, days: true },
    searchFields: ["name", "code"],
  });
}

export async function getPaymentTermById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "paymentTerms",
    id,
    companyId,
    "Payment term",
  );
  return serializeRow(record);
}

export async function createPaymentTerm(
  companyId: string,
  data: CreatePaymentTermInput,
) {
  await assertUniqueInCompany(
    "paymentTerms",
    companyId,
    "code",
    data.code,
    undefined,
    `Payment term '${data.code}'`,
  );

  return runInTransaction(async (tx) => {
    if (data.isDefault) await clearDefaultFlag("paymentTerms", companyId, tx);

    return tx.paymentTerms.create({
      data: { id: crypto.randomUUID(), companyId, ...data },
    });
  });
}

export async function updatePaymentTerm(
  companyId: string,
  id: string,
  data: UpdatePaymentTermInput,
) {
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "paymentTerms",
      companyId,
      "code",
      data.code,
      id,
      `Payment term '${data.code}'`,
    );
  }

  return runInTransaction(async (tx) => {
    await findTenantRecordOrThrow(
      "paymentTerms",
      id,
      companyId,
      "Payment term",
      tx,
    );
    if (data.isDefault) await clearDefaultFlag("paymentTerms", companyId, tx);

    return tx.paymentTerms.update({
      where: { id },
      data: { ...data, updatedAt: new Date() },
    });
  });
}

export async function deletePaymentTerm(companyId: string, id: string) {
  return softDeleteTenantRecord("paymentTerms", id, companyId, "Payment term", {
    extraData: { isDefault: false, updatedAt: new Date() },
  });
}
