import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { serializeRow } from "../../../shared/db/serialize";
import { assertPositiveDecimal } from "../../../shared/utils/money";
import { AppError } from "../../../shared/http/errors";
import { exchangeRatesQueryConfig } from "./exchange-rates.query.config";
import type {
  CreateExchangeRateInput,
  UpdateExchangeRateInput,
} from "./exchange-rates.schema";
export const listExchangeRates = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  executeQuery(exchangeRatesQueryConfig, companyId, query, {
    include: {
      fromCurrency: { select: { code: true } },
      toCurrency: { select: { code: true } },
    },
  });
export const lookupExchangeRates = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  listTenantLookup("exchangeRates", companyId, query, {
    select: {
      id: true,
      fromCurrencyId: true,
      toCurrencyId: true,
      rate: true,
      effectiveDate: true,
    },
    searchFields: [],
    orderBy: { effectiveDate: "desc" },
  });
export async function getExchangeRate(companyId: string, id: string) {
  return serializeRow(
    await findTenantRecordOrThrow(
      "exchangeRates",
      id,
      companyId,
      "Exchange rate",
    ),
  );
}
export async function createExchangeRate(
  companyId: string,
  data: CreateExchangeRateInput,
) {
  const row = await runInTransaction(async (tx) => {
    await assertBelongsToCompany(
      "currencies",
      data.fromCurrencyId,
      companyId,
      "From currency",
      tx,
    );
    await assertBelongsToCompany(
      "currencies",
      data.toCurrencyId,
      companyId,
      "To currency",
      tx,
    );
    return tx.exchangeRates.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        ...data,
        rate: assertPositiveDecimal(data.rate, "Rate"),
      },
    });
  });
  return serializeRow(row);
}
export async function updateExchangeRate(
  companyId: string,
  id: string,
  data: UpdateExchangeRateInput,
) {
  const row = await runInTransaction(async (tx) => {
    const existing = await tx.exchangeRates.findFirst({
      where: { id, companyId, deletedAt: null },
    });
    if (!existing) throw AppError.notFound("Exchange rate not found");
    const from = data.fromCurrencyId ?? existing.fromCurrencyId;
    const to = data.toCurrencyId ?? existing.toCurrencyId;
    if (from === to) throw AppError.badRequest("Currencies must differ");
    await assertBelongsToCompany(
      "currencies",
      from,
      companyId,
      "From currency",
      tx,
    );
    await assertBelongsToCompany(
      "currencies",
      to,
      companyId,
      "To currency",
      tx,
    );
    return tx.exchangeRates.update({
      where: { id, companyId, deletedAt: null },
      data: {
        ...data,
        rate:
          data.rate === undefined
            ? undefined
            : assertPositiveDecimal(data.rate, "Rate"),
        updatedAt: new Date(),
      },
    });
  });
  return serializeRow(row);
}
export const deleteExchangeRate = (companyId: string, id: string) =>
  softDeleteTenantRecord("exchangeRates", id, companyId, "Exchange rate", {
    extraData: { updatedAt: new Date() },
  });
