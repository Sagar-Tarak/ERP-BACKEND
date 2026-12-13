import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import type { account_nature } from "../../../generated/prisma/client";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { ledgersQueryConfig } from "./ledgers.query.config";
import type { CreateLedgerInput, UpdateLedgerInput } from "./ledgers.schema";

export async function listLedgers(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(ledgersQueryConfig, companyId, query);
}

export async function lookupLedgers(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("ledgerAccounts", companyId, query, {
    select: { id: true, name: true, code: true, nature: true },
    searchFields: ["name", "code"],
  });
}

export async function getLedgerById(companyId: string, id: string) {
  const row = await prisma.ledgerAccounts.findFirst({
    where: { id, companyId, deletedAt: null },
  });
  if (!row) throw AppError.notFound("Ledger account not found");
  return serializeRow(row);
}

async function resolveGroupNature(
  companyId: string,
  groupId: string,
): Promise<{ id: string; nature: account_nature }> {
  const group = await prisma.accountGroups.findFirst({
    where: { id: groupId, companyId, deletedAt: null },
    select: { id: true, nature: true },
  });
  if (!group) {
    throw AppError.badRequest("Account group does not exist in this company");
  }
  return group;
}

export async function createLedger(
  companyId: string,
  userId: string,
  data: CreateLedgerInput,
) {
  const group = await resolveGroupNature(companyId, data.groupId);

  const created = await runInTransaction(async (tx) => {
    const code = await generateNextCode(companyId, "LEDGER", { executor: tx });
    return tx.ledgerAccounts.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        code,
        name: data.name,
        shortName: data.shortName,
        isBlocked: data.isBlocked,
        costCenterRequired: data.costCenterRequired,
        groupId: group.id,
        nature: group.nature,
        openingBalance: String(data.openingBalance),
        openingBalanceType: data.openingBalanceType,
        description: data.description,
        isActive: data.isActive,
        createdBy: userId,
      },
    });
  });

  return serializeRow(created);
}

export async function updateLedger(
  companyId: string,
  id: string,
  data: UpdateLedgerInput,
) {
  const nature = data.groupId
    ? (await resolveGroupNature(companyId, data.groupId)).nature
    : undefined;

  await findTenantRecordOrThrow(
    "ledgerAccounts",
    id,
    companyId,
    "Ledger account",
  );

  const updated = await prisma.ledgerAccounts.update({
    where: { id },
    data: {
      ...data,
      ...(nature !== undefined ? { nature } : {}),
      ...(data.openingBalance !== undefined
        ? { openingBalance: String(data.openingBalance) }
        : {}),
      updatedAt: new Date(),
    },
  });

  return serializeRow(updated);
}

export async function deleteLedger(companyId: string, id: string) {
  const deleted = await softDeleteTenantRecord(
    "ledgerAccounts",
    id,
    companyId,
    "Ledger account",
    { extraData: { updatedAt: new Date() } },
  );
  return serializeRow(deleted as Record<string, unknown>);
}
