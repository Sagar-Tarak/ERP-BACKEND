import { prisma } from "../../../db/prisma";
import type { Prisma, bankAccounts } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./bank-accounts.schema";

export async function listBankAccounts(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(
    opts.search,
    "accountName",
    "bankName",
    "accountNumber",
    "code",
  );
  const where: Prisma.bankAccountsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.bankAccounts.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: { accountName: "asc" },
  });
  return rows;
}

export async function getBankAccountById(companyId: string, id: string) {
  const row = await prisma.bankAccounts.findFirst({
    where: { id, companyId: companyId, deletedAt: null },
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

  const created = await prisma.$transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "BANK_ACCOUNT", {
      executor: tx,
    });

    if (data.isDefault) {
      await tx.bankAccounts.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.bankAccounts.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
        code,
        accountName: data.accountName,
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode,
        swiftCode: data.swiftCode,
        branch: data.branch,
        ledgerAccountId: data.ledgerAccountId,
        isDefault: data.isDefault,
        isActive: data.isActive,
        createdBy: userId,
      },
    });
  });

  return created;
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

  const updated = await prisma.$transaction(async (tx) => {
    await findTenantRecordOrThrow(
      "bankAccounts",
      id,
      companyId,
      "Bank account",
      tx,
    );

    if (data.isDefault) {
      await tx.bankAccounts.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.bankAccounts.update({
      where: { id },
      data: {
        ...(data.accountName !== undefined
          ? { accountName: data.accountName }
          : {}),
        ...(data.bankName !== undefined ? { bankName: data.bankName } : {}),
        ...(data.accountNumber !== undefined
          ? { accountNumber: data.accountNumber }
          : {}),
        ...(data.ifscCode !== undefined ? { ifscCode: data.ifscCode } : {}),
        ...(data.swiftCode !== undefined ? { swiftCode: data.swiftCode } : {}),
        ...(data.branch !== undefined ? { branch: data.branch } : {}),
        ...(data.ledgerAccountId !== undefined
          ? { ledgerAccountId: data.ledgerAccountId }
          : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        updatedAt: new Date(),
      },
    });
  });

  return updated;
}

export async function deleteBankAccount(companyId: string, id: string) {
  await findTenantRecordOrThrow("bankAccounts", id, companyId, "Bank account");

  const deleted = await prisma.bankAccounts.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false,
      isDefault: false,
      updatedAt: new Date(),
    },
  });

  return deleted;
}
