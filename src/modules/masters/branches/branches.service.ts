import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { assertHierarchyParent } from "../../../shared/db/hierarchy-guard";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  assertUniqueInCompany,
  clearDefaultFlag,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { branchesQueryConfig } from "./branches.query.config";
import type { CreateBranchInput, UpdateBranchInput } from "./branches.schema";

export async function listBranches(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(branchesQueryConfig, companyId, query);
}

export async function lookupBranches(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("branches", companyId, query, {
    select: { id: true, name: true, code: true, stateId: true },
    searchFields: ["name", "code", "city"],
  });
}

export async function getBranchById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "branches",
    id,
    companyId,
    "Branch",
  );
  return serializeRow(record);
}

export async function createBranch(companyId: string, data: CreateBranchInput) {
  await assertBelongsToCompany("states", data.stateId, companyId, "State");
  await assertUniqueInCompany(
    "branches",
    companyId,
    "name",
    { equals: data.name, mode: "insensitive" },
    undefined,
    "Branch name",
  );

  return runInTransaction(async (tx) => {
    await assertHierarchyParent(
      tx,
      "branches",
      companyId,
      undefined,
      data.parentId,
    );
    const code = await generateNextCode(companyId, "BRANCH", { executor: tx });
    if (data.isDefault) {
      await clearDefaultFlag("branches", companyId, tx);
    }
    return tx.branches.create({
      data: { id: crypto.randomUUID(), companyId, code, ...data },
    });
  });
}

export async function updateBranch(
  companyId: string,
  id: string,
  data: UpdateBranchInput,
) {
  await findTenantRecordOrThrow("branches", id, companyId, "Branch");
  await assertBelongsToCompany("states", data.stateId, companyId, "State");
  if (data.name !== undefined) {
    await assertUniqueInCompany(
      "branches",
      companyId,
      "name",
      { equals: data.name, mode: "insensitive" },
      id,
      "Branch name",
    );
  }

  return runInTransaction(async (tx) => {
    await assertHierarchyParent(tx, "branches", companyId, id, data.parentId);
    if (data.isDefault) {
      await clearDefaultFlag("branches", companyId, tx);
    }
    return tx.branches.update({
      where: { id },
      data: { ...data, updatedAt: new Date() },
    });
  });
}

export async function deleteBranch(companyId: string, id: string) {
  return softDeleteTenantRecord("branches", id, companyId, "Branch", {
    extraData: { updatedAt: new Date() },
  });
}
