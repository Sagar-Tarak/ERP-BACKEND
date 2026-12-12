import { z } from "zod";
import { prisma } from "../../db/prisma";
import type { companyAccountingSettings } from "../../generated/prisma/client";
import {
  assertBelongsToCompany,
  type TenantModel,
} from "../../shared/db/tenant-guard";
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

const ACCOUNT_SETTINGS_CHECKS: Array<
  [keyof UpdateAccountingSettingsInput, TenantModel, string]
> = [
  ["defaultPayableAccountId", "ledgerAccounts", "Default payable account"],
  ["defaultPurchaseAccountId", "ledgerAccounts", "Default purchase account"],
  [
    "defaultPurchaseReturnAccountId",
    "ledgerAccounts",
    "Default purchase return account",
  ],
  ["defaultInputTaxAccountId", "ledgerAccounts", "Default input tax account"],
  ["defaultCashAccountId", "ledgerAccounts", "Default cash account"],
  ["defaultBankAccountId", "bankAccounts", "Default bank account"],
  ["retainedEarningsAccountId", "ledgerAccounts", "Retained earnings account"],
  ["roundOffAccountId", "ledgerAccounts", "Round-off account"],
];

export async function updateAccountingSettings(
  companyId: string,
  userId: string,
  data: UpdateAccountingSettingsInput,
) {
  await Promise.all(
    ACCOUNT_SETTINGS_CHECKS.map(([field, model, label]) =>
      assertBelongsToCompany(model, data[field], companyId, label),
    ),
  );

  return prisma.companyAccountingSettings.upsert({
    where: { companyId },
    update: {
      ...data,
      updatedBy: userId,
      updatedAt: new Date(),
    },
    create: {
      id: crypto.randomUUID(),
      companyId,
      ...data,
      updatedBy: userId,
    },
  });
}
