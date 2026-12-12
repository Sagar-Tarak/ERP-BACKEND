import { prisma } from "../../../db/prisma";
import type { Prisma, accountGroups } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import type {
  CreateAccountGroupInput,
  UpdateAccountGroupInput,
} from "./account-groups.schema";

export async function listAccountGroups(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    nature?: "asset" | "liability" | "equity" | "income" | "expense";
    parentId?: string;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.accountGroupsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(opts.nature ? { nature: opts.nature } : {}),
    ...(opts.parentId ? { parentId: opts.parentId } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.accountGroups.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: [{ code: "asc" }, { name: "asc" }],
  });
  return rows;
}

export async function createAccountGroup(
  companyId: string,
  userId: string,
  data: CreateAccountGroupInput,
) {
  await assertBelongsToCompany(
    "accountGroups",
    data.parentId,
    companyId,
    "Parent account group",
  );

  const created = await prisma.$transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "ACCOUNT_GROUP", {
      executor: tx,
    });

    return tx.accountGroups.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
        code,
        name: data.name,
        nature: data.nature,
        parentId: data.parentId ?? null,
        description: data.description,
        isActive: data.isActive,
        createdBy: userId,
      },
    });
  });

  return created;
}

export async function updateAccountGroup(
  companyId: string,
  id: string,
  data: UpdateAccountGroupInput,
) {
  if (data.parentId === id) {
    throw AppError.badRequest("An account group cannot be its own parent");
  }

  await assertBelongsToCompany(
    "accountGroups",
    data.parentId,
    companyId,
    "Parent account group",
  );

  await findTenantRecordOrThrow(
    "accountGroups",
    id,
    companyId,
    "Account group",
  );

  const updated = await prisma.accountGroups.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return updated;
}

export async function deleteAccountGroup(companyId: string, id: string) {
  const existing = await prisma.accountGroups.findFirst({
    where: { id, companyId: companyId, deletedAt: null },
  });

  if (!existing) throw AppError.notFound("Account group not found");
  if (existing.isSystem) {
    throw AppError.badRequest("System account groups cannot be deleted");
  }

  const deleted = await prisma.accountGroups.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return deleted;
}
