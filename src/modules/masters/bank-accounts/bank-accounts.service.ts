import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { bankAccounts, ledgerAccounts } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./bank-accounts.schema";

export async function listBankAccounts(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean }
) {
  const conditions = [
    eq(bankAccounts.companyId, companyId),
    isNull(bankAccounts.deletedAt),
  ];
  if (opts.activeOnly) conditions.push(eq(bankAccounts.isActive, true));

  const searchFilter = buildSearchFilter(
    opts.search,
    bankAccounts.accountName,
    bankAccounts.bankName,
    bankAccounts.accountNumber,
    bankAccounts.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(bankAccounts)
    .where(and(...conditions))
    .orderBy(asc(bankAccounts.accountName));
}

export async function getBankAccountById(companyId: string, id: string) {
  const [row] = await db
    .select()
    .from(bankAccounts)
    .where(
      and(
        eq(bankAccounts.id, id),
        eq(bankAccounts.companyId, companyId),
        isNull(bankAccounts.deletedAt)
      )
    )
    .limit(1);

  if (!row) throw AppError.notFound("Bank account not found");
  return row;
}

export async function createBankAccount(
  companyId: string,
  userId: string,
  data: CreateBankAccountInput
) {
  await assertBelongsToCompany(
    ledgerAccounts,
    data.ledgerAccountId,
    companyId,
    "Ledger account"
  );

  return db.transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "BANK_ACCOUNT", {
      executor: tx,
    });

    if (data.isDefault) {
      await tx
        .update(bankAccounts)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(bankAccounts.companyId, companyId),
            isNull(bankAccounts.deletedAt)
          )
        );
    }

    const [created] = await tx
      .insert(bankAccounts)
      .values({
        id: crypto.randomUUID(),
        companyId,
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
      })
      .returning();

    return created;
  });
}

export async function updateBankAccount(
  companyId: string,
  id: string,
  data: UpdateBankAccountInput
) {
  await assertBelongsToCompany(
    ledgerAccounts,
    data.ledgerAccountId,
    companyId,
    "Ledger account"
  );

  return db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(bankAccounts)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(bankAccounts.companyId, companyId),
            isNull(bankAccounts.deletedAt)
          )
        );
    }

    const [updated] = await tx
      .update(bankAccounts)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(bankAccounts.id, id),
          eq(bankAccounts.companyId, companyId),
          isNull(bankAccounts.deletedAt)
        )
      )
      .returning();

    if (!updated) throw AppError.notFound("Bank account not found");
    return updated;
  });
}

export async function deleteBankAccount(companyId: string, id: string) {
  const [deleted] = await db
    .update(bankAccounts)
    .set({
      deletedAt: new Date(),
      isActive: false,
      isDefault: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(bankAccounts.id, id),
        eq(bankAccounts.companyId, companyId),
        isNull(bankAccounts.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Bank account not found");
  return deleted;
}
