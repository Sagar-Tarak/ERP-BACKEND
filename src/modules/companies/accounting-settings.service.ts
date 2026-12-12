import { z } from "zod";
import { prisma } from "../../db/prisma";
import type { companyAccountingSettings } from "../../generated/prisma/client";
import { assertBelongsToCompany } from "../../shared/db/tenant-guard";
import type { DbExecutor } from "../../shared/engines/code-generator";
import { AppError } from "../../shared/http/errors";

export const updateAccountingSettingsSchema = z.object({
  defaultPayableAccountId: z.string().min(1).nullable().optional(),
  defaultPurchaseAccountId: z.string().min(1).nullable().optional(),
  defaultPurchaseReturnAccountId: z.string().min(1).nullable().optional(),
  defaultInputTaxAccountId: z.string().min(1).nullable().optional(),
  defaultCashAccountId: z.string().min(1).nullable().optional(),
  defaultBankAccountId: z.string().min(1).nullable().optional(),
  retainedEarningsAccountId: z.string().min(1).nullable().optional(),
  roundOffAccountId: z.string().min(1).nullable().optional(),
});

export type UpdateAccountingSettingsInput = z.infer<
  typeof updateAccountingSettingsSchema
>;

/**
 * Seeds a clean default Chart of Accounts & Company Accounting Settings
 * inside the company creation transaction.
 */
export async function seedDefaultAccountingSetup(
  companyId: string,
  userId: string,
  tx: DbExecutor,
) {
  const assetsId = crypto.randomUUID();
  const currentAssetsId = crypto.randomUUID();
  const liabilitiesId = crypto.randomUUID();
  const currentLiabilitiesId = crypto.randomUUID();
  const dutiesTaxesId = crypto.randomUUID();
  const equityId = crypto.randomUUID();
  const incomeId = crypto.randomUUID();
  const expensesId = crypto.randomUUID();
  const directExpensesId = crypto.randomUUID();

  await tx.accountGroups.createMany({
    data: [
      {
        id: assetsId,
        companyId: companyId,
        code: "AG-001",
        name: "Assets",
        nature: "asset",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: currentAssetsId,
        companyId: companyId,
        code: "AG-002",
        name: "Current Assets",
        nature: "asset",
        parentId: assetsId,
        isSystem: true,
        createdBy: userId,
      },
      {
        id: liabilitiesId,
        companyId: companyId,
        code: "AG-003",
        name: "Liabilities",
        nature: "liability",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: currentLiabilitiesId,
        companyId: companyId,
        code: "AG-004",
        name: "Current Liabilities",
        nature: "liability",
        parentId: liabilitiesId,
        isSystem: true,
        createdBy: userId,
      },
      {
        id: dutiesTaxesId,
        companyId: companyId,
        code: "AG-005",
        name: "Duties & Taxes",
        nature: "liability",
        parentId: currentLiabilitiesId,
        isSystem: true,
        createdBy: userId,
      },
      {
        id: equityId,
        companyId: companyId,
        code: "AG-006",
        name: "Equity",
        nature: "equity",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: incomeId,
        companyId: companyId,
        code: "AG-007",
        name: "Income",
        nature: "income",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: expensesId,
        companyId: companyId,
        code: "AG-008",
        name: "Expenses",
        nature: "expense",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: directExpensesId,
        companyId: companyId,
        code: "AG-009",
        name: "Direct Expenses",
        nature: "expense",
        parentId: expensesId,
        isSystem: true,
        createdBy: userId,
      },
    ],
  });

  const cashId = crypto.randomUUID();
  const bankLedgerId = crypto.randomUUID();
  const payableId = crypto.randomUUID();
  const inputTaxId = crypto.randomUUID();
  const retainedId = crypto.randomUUID();
  const purchaseId = crypto.randomUUID();
  const purchaseReturnId = crypto.randomUUID();
  const roundOffId = crypto.randomUUID();

  await tx.ledgerAccounts.createMany({
    data: [
      {
        id: cashId,
        companyId: companyId,
        code: "ACC-0001",
        name: "Cash in Hand",
        groupId: currentAssetsId,
        nature: "asset",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: bankLedgerId,
        companyId: companyId,
        code: "ACC-0002",
        name: "Bank Accounts",
        groupId: currentAssetsId,
        nature: "asset",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: inputTaxId,
        companyId: companyId,
        code: "ACC-0003",
        name: "Input Tax / GST Receivable",
        groupId: dutiesTaxesId,
        nature: "asset",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: payableId,
        companyId: companyId,
        code: "ACC-0004",
        name: "Accounts Payable",
        groupId: currentLiabilitiesId,
        nature: "liability",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: retainedId,
        companyId: companyId,
        code: "ACC-0005",
        name: "Retained Earnings",
        groupId: equityId,
        nature: "equity",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: purchaseId,
        companyId: companyId,
        code: "ACC-0006",
        name: "Purchase Expense",
        groupId: directExpensesId,
        nature: "expense",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: purchaseReturnId,
        companyId: companyId,
        code: "ACC-0007",
        name: "Purchase Returns",
        groupId: directExpensesId,
        nature: "expense",
        isSystem: true,
        createdBy: userId,
      },
      {
        id: roundOffId,
        companyId: companyId,
        code: "ACC-0008",
        name: "Round Off",
        groupId: expensesId,
        nature: "expense",
        isSystem: true,
        createdBy: userId,
      },
    ],
  });

  await tx.companyAccountingSettings.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      defaultPayableAccountId: payableId,
      defaultPurchaseAccountId: purchaseId,
      defaultPurchaseReturnAccountId: purchaseReturnId,
      defaultInputTaxAccountId: inputTaxId,
      defaultCashAccountId: cashId,
      retainedEarningsAccountId: retainedId,
      roundOffAccountId: roundOffId,
      updatedBy: userId,
    },
  });
}

export async function getAccountingSettings(companyId: string) {
  const settings = await prisma.companyAccountingSettings.findUnique({
    where: { companyId: companyId },
  });

  if (!settings) {
    throw AppError.notFound("Company accounting settings not found");
  }
  return settings;
}

export async function updateAccountingSettings(
  companyId: string,
  userId: string,
  data: UpdateAccountingSettingsInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "ledgerAccounts",
      data.defaultPayableAccountId,
      companyId,
      "Default payable account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.defaultPurchaseAccountId,
      companyId,
      "Default purchase account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.defaultPurchaseReturnAccountId,
      companyId,
      "Default purchase return account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.defaultInputTaxAccountId,
      companyId,
      "Default input tax account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.defaultCashAccountId,
      companyId,
      "Default cash account",
    ),
    assertBelongsToCompany(
      "bankAccounts",
      data.defaultBankAccountId,
      companyId,
      "Default bank account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.retainedEarningsAccountId,
      companyId,
      "Retained earnings account",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.roundOffAccountId,
      companyId,
      "Round-off account",
    ),
  ]);

  const patch = {
    ...(data.defaultPayableAccountId !== undefined
      ? { defaultPayableAccountId: data.defaultPayableAccountId }
      : {}),
    ...(data.defaultPurchaseAccountId !== undefined
      ? { defaultPurchaseAccountId: data.defaultPurchaseAccountId }
      : {}),
    ...(data.defaultPurchaseReturnAccountId !== undefined
      ? { defaultPurchaseReturnAccountId: data.defaultPurchaseReturnAccountId }
      : {}),
    ...(data.defaultInputTaxAccountId !== undefined
      ? { defaultInputTaxAccountId: data.defaultInputTaxAccountId }
      : {}),
    ...(data.defaultCashAccountId !== undefined
      ? { defaultCashAccountId: data.defaultCashAccountId }
      : {}),
    ...(data.defaultBankAccountId !== undefined
      ? { defaultBankAccountId: data.defaultBankAccountId }
      : {}),
    ...(data.retainedEarningsAccountId !== undefined
      ? { retainedEarningsAccountId: data.retainedEarningsAccountId }
      : {}),
    ...(data.roundOffAccountId !== undefined
      ? { roundOffAccountId: data.roundOffAccountId }
      : {}),
  };

  const result = await prisma.companyAccountingSettings.upsert({
    where: { companyId: companyId },
    update: {
      ...patch,
      updatedBy: userId,
      updatedAt: new Date(),
    },
    create: {
      id: crypto.randomUUID(),
      companyId: companyId,
      ...patch,
      updatedBy: userId,
    },
  });

  return result;
}
