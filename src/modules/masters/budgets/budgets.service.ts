import { prisma } from "../../../db/prisma";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { budgetsQueryConfig } from "./budgets.query.config";
import type { CreateBudgetInput, UpdateBudgetInput } from "./budgets.schema";

export async function listBudgets(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(budgetsQueryConfig, companyId, query);
  return rows;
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
      companyId,
      departmentId: data.departmentId,
      costCenterId: data.costCenterId,
      financialYear: data.financialYear,
      allocatedAmount: String(data.allocatedAmount),
      isActive: data.isActive,
      createdBy: userId,
    },
  });

  return serializeRow(created);
}

export async function updateBudget(
  companyId: string,
  id: string,
  data: UpdateBudgetInput,
) {
  await findTenantRecordOrThrow("budgets", id, companyId, "Budget");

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

  return serializeRow(updated);
}
