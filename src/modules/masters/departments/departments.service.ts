import { prisma } from "../../../db/prisma";
import type { Prisma } from "../../../generated/prisma/client";
import { runInTransaction } from "../../../db/after-commit";
import { assertHierarchyParent } from "../../../shared/db/hierarchy-guard";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  assertUserInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import {
  generateNextCode,
  type DbExecutor,
} from "../../../shared/engines/code-generator";
import { departmentsQueryConfig } from "./departments.query.config";
import type {
  CreateDepartmentInput,
  UpdateDepartmentInput,
} from "./departments.schema";

export async function listDepartments(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(departmentsQueryConfig, companyId, query);
  return rows;
}

export async function lookupDepartments(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("departments", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  });
}

export async function getDepartmentById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "departments",
    id,
    companyId,
    "Department",
  );
  return serializeRow(record);
}

export async function createDepartment(
  companyId: string,
  data: CreateDepartmentInput,
  executor: DbExecutor = prisma,
): Promise<Prisma.departmentsGetPayload<object>> {
  if (data.parentId && executor === prisma)
    return runInTransaction(async (tx) => {
      await assertHierarchyParent(
        tx,
        "departments",
        companyId,
        undefined,
        data.parentId,
      );
      return createDepartment(companyId, data, tx);
    });
  await assertUserInCompany(
    data.headUserId,
    companyId,
    "Department head",
    executor,
  );
  await assertUniqueInCompany(
    "departments",
    companyId,
    "name",
    { equals: data.name, mode: "insensitive" },
    undefined,
    "Department name",
    executor,
  );
  const code = await generateNextCode(companyId, "DEPARTMENT", { executor });

  return executor.departments.create({
    data: { id: crypto.randomUUID(), companyId, code, ...data },
  });
}

export async function updateDepartment(
  companyId: string,
  id: string,
  data: UpdateDepartmentInput,
  executor: DbExecutor = prisma,
): Promise<Prisma.departmentsGetPayload<object>> {
  if (data.parentId && executor === prisma)
    return runInTransaction(async (tx) => {
      await assertHierarchyParent(
        tx,
        "departments",
        companyId,
        id,
        data.parentId,
      );
      return updateDepartment(companyId, id, data, tx);
    });
  await assertUserInCompany(
    data.headUserId,
    companyId,
    "Department head",
    executor,
  );
  await findTenantRecordOrThrow(
    "departments",
    id,
    companyId,
    "Department",
    executor,
  );
  if (data.name !== undefined) {
    await assertUniqueInCompany(
      "departments",
      companyId,
      "name",
      { equals: data.name, mode: "insensitive" },
      id,
      "Department name",
      executor,
    );
  }

  return executor.departments.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteDepartment(companyId: string, id: string) {
  return softDeleteTenantRecord("departments", id, companyId, "Department", {
    extraData: { updatedAt: new Date() },
  });
}
