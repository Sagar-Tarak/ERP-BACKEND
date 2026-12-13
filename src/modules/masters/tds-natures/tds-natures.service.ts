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
import { tdsNaturesQueryConfig } from "./tds-natures.query.config";
import type {
  CreateTdsNatureInput,
  UpdateTdsNatureInput,
} from "./tds-natures.schema";
export const listTdsNatures = (
  companyId: string,
  query: Record<string, unknown>,
) => executeQuery(tdsNaturesQueryConfig, companyId, query);
export const lookupTdsNatures = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  listTenantLookup("tdsNatures", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  });
export async function getTdsNature(companyId: string, id: string) {
  return serializeRow(
    await findTenantRecordOrThrow("tdsNatures", id, companyId, "TDS nature"),
  );
}
export async function createTdsNature(
  companyId: string,
  data: CreateTdsNatureInput,
) {
  const row = await runInTransaction(async (tx) => {
    await assertBelongsToCompany(
      "taxSections",
      data.taxSectionId,
      companyId,
      "Tax section",
      tx,
    );
    return tx.tdsNatures.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        ...data,
        thresholdAmount: assertNonNegativeDecimal(
          data.thresholdAmount,
          "Threshold amount",
        ),
      },
    });
  });
  return serializeRow(row);
}
export async function updateTdsNature(
  companyId: string,
  id: string,
  data: UpdateTdsNatureInput,
) {
  const row = await runInTransaction(async (tx) => {
    await findTenantRecordOrThrow(
      "tdsNatures",
      id,
      companyId,
      "TDS nature",
      tx,
    );
    await assertBelongsToCompany(
      "taxSections",
      data.taxSectionId,
      companyId,
      "Tax section",
      tx,
    );
    return tx.tdsNatures.update({
      where: { id, companyId, deletedAt: null },
      data: {
        ...data,
        thresholdAmount:
          data.thresholdAmount === undefined
            ? undefined
            : assertNonNegativeDecimal(
                data.thresholdAmount,
                "Threshold amount",
              ),
        updatedAt: new Date(),
      },
    });
  });
  return serializeRow(row);
}
export const deleteTdsNature = (companyId: string, id: string) =>
  softDeleteTenantRecord("tdsNatures", id, companyId, "TDS nature", {
    extraData: { updatedAt: new Date() },
  });
