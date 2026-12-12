import { prisma } from "../../../db/prisma";
import type { Prisma, departments } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertUserInCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateDepartmentInput,
  UpdateDepartmentInput,
} from "./departments.schema";

export async function listDepartments(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.departmentsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.departments.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: { name: "asc" },
  });
  return rows;
}

export async function createDepartment(
  companyId: string,
  data: CreateDepartmentInput,
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");
  const code = await codeGenerationService.next(companyId, "DEPARTMENT");

  const created = await prisma.departments.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      code,
      name: data.name,
      headUserId: data.headUserId,
      isActive: data.isActive,
    },
  });

  return created;
}

export async function updateDepartment(
  companyId: string,
  id: string,
  data: UpdateDepartmentInput,
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");

  await findTenantRecordOrThrow("departments", id, companyId, "Department");

  const updated = await prisma.departments.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.headUserId !== undefined ? { headUserId: data.headUserId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return updated;
}

export async function deleteDepartment(companyId: string, id: string) {
  await findTenantRecordOrThrow("departments", id, companyId, "Department");

  const deleted = await prisma.departments.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return deleted;
}
