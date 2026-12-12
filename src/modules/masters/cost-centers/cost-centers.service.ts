import { prisma } from "../../../db/prisma";
import type { Prisma, costCenters } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from "./cost-centers.schema";

export async function listCostCenters(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    departmentId?: string;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.costCentersWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(opts.departmentId ? { departmentId: opts.departmentId } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.costCenters.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: { name: "asc" },
  });
  return rows;
}

export async function createCostCenter(
  companyId: string,
  data: CreateCostCenterInput,
) {
  await assertBelongsToCompany(
    "departments",
    data.departmentId,
    companyId,
    "Department",
  );
  const code = await codeGenerationService.next(companyId, "COST_CENTER");

  const created = await prisma.costCenters.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      code,
      name: data.name,
      departmentId: data.departmentId,
      isActive: data.isActive,
    },
  });

  return created;
}

export async function updateCostCenter(
  companyId: string,
  id: string,
  data: UpdateCostCenterInput,
) {
  await assertBelongsToCompany(
    "departments",
    data.departmentId,
    companyId,
    "Department",
  );

  await findTenantRecordOrThrow("costCenters", id, companyId, "Cost center");

  const updated = await prisma.costCenters.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.departmentId !== undefined
        ? { departmentId: data.departmentId }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return updated;
}

export async function deleteCostCenter(companyId: string, id: string) {
  await findTenantRecordOrThrow("costCenters", id, companyId, "Cost center");

  const deleted = await prisma.costCenters.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return deleted;
}
