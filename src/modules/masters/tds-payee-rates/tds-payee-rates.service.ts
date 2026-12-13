import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { serializeRow } from "../../../shared/db/serialize";
import { assertNonNegativeDecimal } from "../../../shared/utils/money";
import { AppError } from "../../../shared/http/errors";
import { tdsPayeeRatesQueryConfig } from "./tds-payee-rates.query.config";
import type {
  CreateTdsPayeeRateInput,
  UpdateTdsPayeeRateInput,
} from "./tds-payee-rates.schema";
export const listTdsPayeeRates = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  executeQuery(tdsPayeeRatesQueryConfig, companyId, query, {
    include: {
      tdsNatures: { select: { code: true, name: true } },
      tdsPayeeCategories: { select: { code: true, name: true } },
    },
  });
export const lookupTdsPayeeRates = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  listTenantLookup("tdsPayeeRates", companyId, query, {
    select: {
      id: true,
      tdsNatureId: true,
      tdsPayeeCategoryId: true,
      rate: true,
      effectiveFrom: true,
      effectiveTo: true,
    },
    searchFields: [],
    orderBy: { effectiveFrom: "desc" },
  });
export async function getTdsPayeeRate(companyId: string, id: string) {
  return serializeRow(
    await findTenantRecordOrThrow(
      "tdsPayeeRates",
      id,
      companyId,
      "TDS payee rate",
    ),
  );
}
export async function createTdsPayeeRate(
  companyId: string,
  data: CreateTdsPayeeRateInput,
) {
  const row = await runInTransaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM companies WHERE id = ${companyId} FOR UPDATE`;
    await assertBelongsToCompany(
      "tdsNatures",
      data.tdsNatureId,
      companyId,
      "TDS nature",
      tx,
    );
    await assertBelongsToCompany(
      "tdsPayeeCategories",
      data.tdsPayeeCategoryId,
      companyId,
      "TDS payee category",
      tx,
    );
    const overlap = await tx.tdsPayeeRates.findFirst({
      where: {
        companyId,
        tdsNatureId: data.tdsNatureId,
        tdsPayeeCategoryId: data.tdsPayeeCategoryId,
        deletedAt: null,
        ...(data.effectiveTo
          ? { effectiveFrom: { lte: data.effectiveTo } }
          : {}),
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: data.effectiveFrom } },
        ],
      },
    });
    if (overlap) throw AppError.conflict("TDS rate effective dates overlap");
    return tx.tdsPayeeRates.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        ...data,
        rate: assertNonNegativeDecimal(data.rate, "Rate"),
        panMissingRate: assertNonNegativeDecimal(
          data.panMissingRate,
          "PAN missing rate",
        ),
      },
    });
  });
  return serializeRow(row);
}
export async function updateTdsPayeeRate(
  companyId: string,
  id: string,
  data: UpdateTdsPayeeRateInput,
) {
  const row = await runInTransaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM companies WHERE id = ${companyId} FOR UPDATE`;
    const existing = await tx.tdsPayeeRates.findFirst({
      where: { id, companyId, deletedAt: null },
    });
    if (!existing) throw AppError.notFound("TDS payee rate not found");
    const from = data.effectiveFrom ?? existing.effectiveFrom;
    const to =
      data.effectiveTo === undefined ? existing.effectiveTo : data.effectiveTo;
    const nature = data.tdsNatureId ?? existing.tdsNatureId;
    const category = data.tdsPayeeCategoryId ?? existing.tdsPayeeCategoryId;
    if (to && to < from)
      throw AppError.badRequest("End date must not precede start date");
    await assertBelongsToCompany(
      "tdsNatures",
      nature,
      companyId,
      "TDS nature",
      tx,
    );
    await assertBelongsToCompany(
      "tdsPayeeCategories",
      category,
      companyId,
      "TDS payee category",
      tx,
    );
    const overlap = await tx.tdsPayeeRates.findFirst({
      where: {
        companyId,
        id: { not: id },
        tdsNatureId: nature,
        tdsPayeeCategoryId: category,
        deletedAt: null,
        ...(to ? { effectiveFrom: { lte: to } } : {}),
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: from } }],
      },
    });
    if (overlap) throw AppError.conflict("TDS rate effective dates overlap");
    return tx.tdsPayeeRates.update({
      where: { id, companyId, deletedAt: null },
      data: {
        ...data,
        rate:
          data.rate === undefined
            ? undefined
            : assertNonNegativeDecimal(data.rate, "Rate"),
        panMissingRate:
          data.panMissingRate === undefined
            ? undefined
            : assertNonNegativeDecimal(data.panMissingRate, "PAN missing rate"),
        updatedAt: new Date(),
      },
    });
  });
  return serializeRow(row);
}
export const deleteTdsPayeeRate = (companyId: string, id: string) =>
  softDeleteTenantRecord("tdsPayeeRates", id, companyId, "TDS payee rate", {
    extraData: { updatedAt: new Date() },
  });
