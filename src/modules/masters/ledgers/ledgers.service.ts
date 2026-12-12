import { findTenantRecordOrThrow } from "../../../shared/db/tenant-guard";
import { prisma } from "../../../db/prisma";
import type { Prisma, ledgerAccounts } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type { CreateLedgerInput, UpdateLedgerInput } from "./ledgers.schema";

function mapLedger(row: ledgerAccounts) {
  return {
    id: row.id,
    companyId: row.companyId,
    code: row.code,
    name: row.name,
    groupId: row.groupId,
    nature: row.nature,
    isSystem: row.isSystem,
    openingBalance: row.openingBalance.toString(),
    openingBalanceType: row.openingBalanceType,
    description: row.description,
    isActive: row.isActive,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export async function listLedgers(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    groupId?: string;
    nature?: "asset" | "liability" | "equity" | "income" | "expense";
    limit: number;
    sortOrder?: "asc" | "desc";
    offset: number;
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.ledgerAccountsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(opts.groupId ? { groupId: opts.groupId } : {}),
    ...(opts.nature ? { nature: opts.nature } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.ledgerAccounts.findMany({
      where,
      orderBy: [
        { code: opts.sortOrder ?? "asc" },
        { name: opts.sortOrder ?? "asc" },
      ],
      take: opts.limit,
      skip: opts.offset,
    }),
    prisma.ledgerAccounts.count({ where }),
  ]);

  return { rows: rows.map(mapLedger), total };
}

export async function getLedgerById(companyId: string, id: string) {
  const row = await prisma.ledgerAccounts.findFirst({
    where: { id, companyId: companyId, deletedAt: null },
  });

  if (!row) throw AppError.notFound("Ledger account not found");
  return mapLedger(row);
}

export async function createLedger(
  companyId: string,
  userId: string,
  data: CreateLedgerInput,
) {
  const group = await prisma.accountGroups.findFirst({
    where: { id: data.groupId, companyId: companyId, deletedAt: null },
    select: { id: true, nature: true },
  });

  if (!group) {
    throw AppError.badRequest("Account group does not exist in this company");
  }

  const created = await prisma.$transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "LEDGER", {
      executor: tx,
    });

    return tx.ledgerAccounts.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
        code,
        name: data.name,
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

  return mapLedger(created);
}

export async function updateLedger(
  companyId: string,
  id: string,
  data: UpdateLedgerInput,
) {
  let nature:
    "asset" | "liability" | "equity" | "income" | "expense" | undefined;

  if (data.groupId) {
    const group = await prisma.accountGroups.findFirst({
      where: { id: data.groupId, companyId: companyId, deletedAt: null },
      select: { id: true, nature: true },
    });

    if (!group) {
      throw AppError.badRequest("Account group does not exist in this company");
    }
    nature = group.nature;
  }

  await findTenantRecordOrThrow(
    "ledgerAccounts",
    id,
    companyId,
    "Ledger account",
  );

  const updated = await prisma.ledgerAccounts.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.groupId !== undefined ? { groupId: data.groupId } : {}),
      ...(nature !== undefined ? { nature } : {}),
      ...(data.openingBalance !== undefined
        ? { openingBalance: String(data.openingBalance) }
        : {}),
      ...(data.openingBalanceType !== undefined
        ? { openingBalanceType: data.openingBalanceType }
        : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return mapLedger(updated);
}

export async function deleteLedger(companyId: string, id: string) {
  const existing = await getLedgerById(companyId, id);
  if (existing.isSystem) {
    throw AppError.badRequest("System ledger accounts cannot be deleted");
  }

  const deleted = await prisma.ledgerAccounts.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return mapLedger(deleted);
}
