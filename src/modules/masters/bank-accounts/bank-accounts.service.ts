import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  assertBelongsToCompany,
  clearDefaultFlag,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { bankAccountsQueryConfig } from "./bank-accounts.query.config";
import type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./bank-accounts.schema";

export async function listBankAccounts(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(
    bankAccountsQueryConfig,
    companyId,
    query,
  );
  return rows;
}

export async function lookupBankAccounts(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("bankAccounts", companyId, query, {
    select: { id: true, accountName: true, bankName: true, code: true },
    searchFields: ["accountName", "bankName", "code"],
    orderBy: { accountName: "asc" },
  });
}

export async function getBankAccountById(companyId: string, id: string) {
  const row = await prisma.bankAccounts.findFirst({
    where: { id, companyId, deletedAt: null },
  });
  if (!row) throw AppError.notFound("Bank account not found");
  return row;
}

export async function createBankAccount(
  companyId: string,
  userId: string,
  data: CreateBankAccountInput,
) {
  await assertBelongsToCompany(
    "ledgerAccounts",
    data.ledgerAccountId,
    companyId,
    "Ledger account",
  );

  return runInTransaction(async (tx) => {
    const code = await generateNextCode(companyId, "BANK_ACCOUNT", {
      executor: tx,
    });
    if (data.isDefault) await clearDefaultFlag("bankAccounts", companyId, tx);

    return tx.bankAccounts.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        code,
        ...data,
        createdBy: userId,
      },
    });
  });
}

export async function updateBankAccount(
  companyId: string,
  id: string,
  data: UpdateBankAccountInput,
) {
  await assertBelongsToCompany(
    "ledgerAccounts",
    data.ledgerAccountId,
    companyId,
    "Ledger account",
  );

  return runInTransaction(async (tx) => {
    await findTenantRecordOrThrow(
      "bankAccounts",
      id,
      companyId,
      "Bank account",
      tx,
    );
    if (data.isDefault) await clearDefaultFlag("bankAccounts", companyId, tx);

    return tx.bankAccounts.update({
      where: { id },
      data: { ...data, updatedAt: new Date() },
    });
  });
}

export async function deleteBankAccount(companyId: string, id: string) {
  return softDeleteTenantRecord("bankAccounts", id, companyId, "Bank account", {
    extraData: { isDefault: false, updatedAt: new Date() },
  });
}
