import { prisma } from "../../../db/prisma";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  assertUserInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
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

export async function createDepartment(
  companyId: string,
  data: CreateDepartmentInput,
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");
  const code = await generateNextCode(companyId, "DEPARTMENT");

  return prisma.departments.create({
    data: { id: crypto.randomUUID(), companyId, code, ...data },
  });
}

export async function updateDepartment(
  companyId: string,
  id: string,
  data: UpdateDepartmentInput,
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");
  await findTenantRecordOrThrow("departments", id, companyId, "Department");

  return prisma.departments.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteDepartment(companyId: string, id: string) {
  return softDeleteTenantRecord("departments", id, companyId, "Department", {
    extraData: { updatedAt: new Date() },
  });
}
