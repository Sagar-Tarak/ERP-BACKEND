import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { accountGroups, ledgerAccounts } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type { CreateLedgerInput, UpdateLedgerInput } from "./ledgers.schema";

export async function listLedgers(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    groupId?: string;
    nature?: "asset" | "liability" | "equity" | "income" | "expense";
    limit: number;
    offset: number;
  }
) {
  const conditions = [
    eq(ledgerAccounts.companyId, companyId),
    isNull(ledgerAccounts.deletedAt),
  ];
  if (opts.activeOnly) conditions.push(eq(ledgerAccounts.isActive, true));
  if (opts.groupId) conditions.push(eq(ledgerAccounts.groupId, opts.groupId));
  if (opts.nature) conditions.push(eq(ledgerAccounts.nature, opts.nature));

  const searchFilter = buildSearchFilter(
    opts.search,
    ledgerAccounts.name,
    ledgerAccounts.code
  );
  if (searchFilter) conditions.push(searchFilter);

  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(ledgerAccounts)
      .where(where)
      .orderBy(asc(ledgerAccounts.code), asc(ledgerAccounts.name))
      .limit(opts.limit)
      .offset(opts.offset),
    db.select({ total: count() }).from(ledgerAccounts).where(where),
  ]);

  return { rows, total };
}

export async function getLedgerById(companyId: string, id: string) {
  const [row] = await db
    .select()
    .from(ledgerAccounts)
    .where(
      and(
        eq(ledgerAccounts.id, id),
        eq(ledgerAccounts.companyId, companyId),
        isNull(ledgerAccounts.deletedAt)
      )
    )
    .limit(1);

  if (!row) throw AppError.notFound("Ledger account not found");
  return row;
}

export async function createLedger(
  companyId: string,
  userId: string,
  data: CreateLedgerInput
) {
  const [group] = await db
    .select({ id: accountGroups.id, nature: accountGroups.nature })
    .from(accountGroups)
    .where(
      and(
        eq(accountGroups.id, data.groupId),
        eq(accountGroups.companyId, companyId),
        isNull(accountGroups.deletedAt)
      )
    )
    .limit(1);

  if (!group) {
    throw AppError.badRequest("Account group does not exist in this company");
  }

  return db.transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "LEDGER", {
      executor: tx,
    });

    const [created] = await tx
      .insert(ledgerAccounts)
      .values({
        id: crypto.randomUUID(),
        companyId,
        code,
        name: data.name,
        groupId: group.id,
        nature: group.nature,
        openingBalance: String(data.openingBalance),
        openingBalanceType: data.openingBalanceType,
        description: data.description,
        isActive: data.isActive,
        createdBy: userId,
      })
      .returning();

    return created;
  });
}

export async function updateLedger(
  companyId: string,
  id: string,
  data: UpdateLedgerInput
) {
  let nature: "asset" | "liability" | "equity" | "income" | "expense" | undefined;

  if (data.groupId) {
    const [group] = await db
      .select({ id: accountGroups.id, nature: accountGroups.nature })
      .from(accountGroups)
      .where(
        and(
          eq(accountGroups.id, data.groupId),
          eq(accountGroups.companyId, companyId),
          isNull(accountGroups.deletedAt)
        )
      )
      .limit(1);

    if (!group) {
      throw AppError.badRequest("Account group does not exist in this company");
    }
    nature = group.nature;
  }

  const [updated] = await db
    .update(ledgerAccounts)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.groupId !== undefined && { groupId: data.groupId }),
      ...(nature !== undefined && { nature }),
      ...(data.openingBalance !== undefined && {
        openingBalance: String(data.openingBalance),
      }),
      ...(data.openingBalanceType !== undefined && {
        openingBalanceType: data.openingBalanceType,
      }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(ledgerAccounts.id, id),
        eq(ledgerAccounts.companyId, companyId),
        isNull(ledgerAccounts.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Ledger account not found");
  return updated;
}

export async function deleteLedger(companyId: string, id: string) {
  const existing = await getLedgerById(companyId, id);
  if (existing.isSystem) {
    throw AppError.badRequest("System ledger accounts cannot be deleted");
  }

  const [deleted] = await db
    .update(ledgerAccounts)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(eq(ledgerAccounts.id, id))
    .returning();

  return deleted;
}
