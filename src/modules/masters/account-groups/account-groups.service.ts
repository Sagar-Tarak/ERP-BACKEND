import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { accountGroupsQueryConfig } from "./account-groups.query.config";
import type {
  CreateAccountGroupInput,
  UpdateAccountGroupInput,
} from "./account-groups.schema";

export async function listAccountGroups(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(
    accountGroupsQueryConfig,
    companyId,
    query,
  );
  return rows;
}

export async function lookupAccountGroups(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("accountGroups", companyId, query, {
    select: { id: true, name: true, code: true, nature: true },
    searchFields: ["name", "code"],
  });
}

export async function getAccountGroupById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "accountGroups",
    id,
    companyId,
    "Account group",
  );
  return serializeRow(record);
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

  return runInTransaction(async (tx) => {
    const code = await generateNextCode(companyId, "ACCOUNT_GROUP", {
      executor: tx,
    });

    return tx.accountGroups.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        code,
        name: data.name,
        standardBalanceType: data.standardBalanceType,
        scheduleNumber: data.scheduleNumber,
        nature: data.nature,
        parentId: data.parentId ?? null,
        description: data.description,
        isActive: data.isActive,
        createdBy: userId,
      },
    });
  });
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

  return prisma.accountGroups.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteAccountGroup(companyId: string, id: string) {
  return softDeleteTenantRecord(
    "accountGroups",
    id,
    companyId,
    "Account group",
    { extraData: { updatedAt: new Date() } },
  );
}
