import { prisma } from "../../../db/prisma";
import type { Prisma, budgets } from "../../../generated/prisma/client";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type { CreateBudgetInput, UpdateBudgetInput } from "./budgets.schema";

function mapBudget(row: budgets) {
  return {
    id: row.id,
    companyId: row.companyId,
    departmentId: row.departmentId,
    costCenterId: row.costCenterId,
    financialYear: row.financialYear,
    allocatedAmount: row.allocatedAmount.toString(),
    committedAmount: row.committedAmount.toString(),
    spentAmount: row.spentAmount.toString(),
    isActive: row.isActive,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listBudgets(
  companyId: string,
  opts: {
    financialYear?: string;
    departmentId?: string;
    costCenterId?: string;
    pagination?: { skip?: number; take?: number };
  },
) {
  const where: Prisma.budgetsWhereInput = {
    companyId: companyId,
    ...(opts.financialYear ? { financialYear: opts.financialYear } : {}),
    ...(opts.departmentId ? { departmentId: opts.departmentId } : {}),
    ...(opts.costCenterId ? { costCenterId: opts.costCenterId } : {}),
  };

  const rows = await prisma.budgets.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: { financialYear: "desc" },
  });
  return rows.map(mapBudget);
}

export async function createBudget(
  companyId: string,
  userId: string,
  data: CreateBudgetInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "departments",
      data.departmentId,
      companyId,
      "Department",
    ),
    assertBelongsToCompany(
      "costCenters",
      data.costCenterId,
      companyId,
      "Cost center",
    ),
  ]);

  const created = await prisma.budgets.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      departmentId: data.departmentId,
      costCenterId: data.costCenterId,
      financialYear: data.financialYear,
      allocatedAmount: String(data.allocatedAmount),
      isActive: data.isActive,
      createdBy: userId,
    },
  });

  return mapBudget(created);
}

export async function updateBudget(
  companyId: string,
  id: string,
  data: UpdateBudgetInput,
) {
  const existing = await prisma.budgets.findFirst({
    where: { id, companyId: companyId },
    select: { id: true },
  });
  if (!existing) throw AppError.notFound("Budget not found");

  const updated = await prisma.budgets.update({
    where: { id },
    data: {
      ...(data.allocatedAmount !== undefined
        ? { allocatedAmount: String(data.allocatedAmount) }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return mapBudget(updated);
}
