import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db";
import {
  accountGroups,
  bankAccounts,
  companyAccountingSettings,
  ledgerAccounts,
} from "../../db/schema/accounting";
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
  tx: DbExecutor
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

  await tx.insert(accountGroups).values([
    { id: assetsId, companyId, code: "AG-001", name: "Assets", nature: "asset", isSystem: true, createdBy: userId },
    { id: currentAssetsId, companyId, code: "AG-002", name: "Current Assets", nature: "asset", parentId: assetsId, isSystem: true, createdBy: userId },
    { id: liabilitiesId, companyId, code: "AG-003", name: "Liabilities", nature: "liability", isSystem: true, createdBy: userId },
    { id: currentLiabilitiesId, companyId, code: "AG-004", name: "Current Liabilities", nature: "liability", parentId: liabilitiesId, isSystem: true, createdBy: userId },
    { id: dutiesTaxesId, companyId, code: "AG-005", name: "Duties & Taxes", nature: "liability", parentId: currentLiabilitiesId, isSystem: true, createdBy: userId },
    { id: equityId, companyId, code: "AG-006", name: "Equity", nature: "equity", isSystem: true, createdBy: userId },
    { id: incomeId, companyId, code: "AG-007", name: "Income", nature: "income", isSystem: true, createdBy: userId },
    { id: expensesId, companyId, code: "AG-008", name: "Expenses", nature: "expense", isSystem: true, createdBy: userId },
    { id: directExpensesId, companyId, code: "AG-009", name: "Direct Expenses", nature: "expense", parentId: expensesId, isSystem: true, createdBy: userId },
  ]);

  const cashId = crypto.randomUUID();
  const bankLedgerId = crypto.randomUUID();
  const payableId = crypto.randomUUID();
  const inputTaxId = crypto.randomUUID();
  const retainedId = crypto.randomUUID();
  const purchaseId = crypto.randomUUID();
  const purchaseReturnId = crypto.randomUUID();
  const roundOffId = crypto.randomUUID();

  await tx.insert(ledgerAccounts).values([
    { id: cashId, companyId, code: "ACC-0001", name: "Cash in Hand", groupId: currentAssetsId, nature: "asset", isSystem: true, createdBy: userId },
    { id: bankLedgerId, companyId, code: "ACC-0002", name: "Bank Accounts", groupId: currentAssetsId, nature: "asset", isSystem: true, createdBy: userId },
    { id: inputTaxId, companyId, code: "ACC-0003", name: "Input Tax / GST Receivable", groupId: dutiesTaxesId, nature: "asset", isSystem: true, createdBy: userId },
    { id: payableId, companyId, code: "ACC-0004", name: "Accounts Payable", groupId: currentLiabilitiesId, nature: "liability", isSystem: true, createdBy: userId },
    { id: retainedId, companyId, code: "ACC-0005", name: "Retained Earnings", groupId: equityId, nature: "equity", isSystem: true, createdBy: userId },
    { id: purchaseId, companyId, code: "ACC-0006", name: "Purchase Expense", groupId: directExpensesId, nature: "expense", isSystem: true, createdBy: userId },
    { id: purchaseReturnId, companyId, code: "ACC-0007", name: "Purchase Returns", groupId: directExpensesId, nature: "expense", isSystem: true, createdBy: userId },
    { id: roundOffId, companyId, code: "ACC-0008", name: "Round Off", groupId: expensesId, nature: "expense", isSystem: true, createdBy: userId },
  ]);

  await tx.insert(companyAccountingSettings).values({
    id: crypto.randomUUID(),
    companyId,
    defaultPayableAccountId: payableId,
    defaultPurchaseAccountId: purchaseId,
    defaultPurchaseReturnAccountId: purchaseReturnId,
    defaultInputTaxAccountId: inputTaxId,
    defaultCashAccountId: cashId,
    retainedEarningsAccountId: retainedId,
    roundOffAccountId: roundOffId,
    updatedBy: userId,
  });
}

export async function getAccountingSettings(companyId: string) {
  const [settings] = await db
    .select()
    .from(companyAccountingSettings)
    .where(eq(companyAccountingSettings.companyId, companyId))
    .limit(1);

  if (!settings) {
    throw AppError.notFound("Company accounting settings not found");
  }
  return settings;
}

export async function updateAccountingSettings(
  companyId: string,
  userId: string,
  data: UpdateAccountingSettingsInput
) {
  await Promise.all([
    assertBelongsToCompany(ledgerAccounts, data.defaultPayableAccountId, companyId, "Default payable account"),
    assertBelongsToCompany(ledgerAccounts, data.defaultPurchaseAccountId, companyId, "Default purchase account"),
    assertBelongsToCompany(ledgerAccounts, data.defaultPurchaseReturnAccountId, companyId, "Default purchase return account"),
    assertBelongsToCompany(ledgerAccounts, data.defaultInputTaxAccountId, companyId, "Default input tax account"),
    assertBelongsToCompany(ledgerAccounts, data.defaultCashAccountId, companyId, "Default cash account"),
    assertBelongsToCompany(bankAccounts, data.defaultBankAccountId, companyId, "Default bank account"),
    assertBelongsToCompany(ledgerAccounts, data.retainedEarningsAccountId, companyId, "Retained earnings account"),
    assertBelongsToCompany(ledgerAccounts, data.roundOffAccountId, companyId, "Round-off account"),
  ]);

  const [updated] = await db
    .update(companyAccountingSettings)
    .set({ ...data, updatedBy: userId, updatedAt: new Date() })
    .where(eq(companyAccountingSettings.companyId, companyId))
    .returning();

  if (updated) return updated;

  const [created] = await db
    .insert(companyAccountingSettings)
    .values({
      id: crypto.randomUUID(),
      companyId,
      ...data,
      updatedBy: userId,
    })
    .returning();

  return created;
}
