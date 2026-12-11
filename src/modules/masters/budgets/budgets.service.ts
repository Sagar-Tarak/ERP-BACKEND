import { and, desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { budgets, costCenters, departments } from "../../../db/schema/masters";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type { CreateBudgetInput, UpdateBudgetInput } from "./budgets.schema";

export async function listBudgets(
  companyId: string,
  opts: {
    financialYear?: string;
    departmentId?: string;
    costCenterId?: string;
  }
) {
  const conditions = [eq(budgets.companyId, companyId)];
  if (opts.financialYear) {
    conditions.push(eq(budgets.financialYear, opts.financialYear));
  }
  if (opts.departmentId) {
    conditions.push(eq(budgets.departmentId, opts.departmentId));
  }
  if (opts.costCenterId) {
    conditions.push(eq(budgets.costCenterId, opts.costCenterId));
  }

  return db
    .select()
    .from(budgets)
    .where(and(...conditions))
    .orderBy(desc(budgets.financialYear));
}

export async function createBudget(
  companyId: string,
  userId: string,
  data: CreateBudgetInput
) {
  await Promise.all([
    assertBelongsToCompany(
      departments,
      data.departmentId,
      companyId,
      "Department"
    ),
    assertBelongsToCompany(
      costCenters,
      data.costCenterId,
      companyId,
      "Cost center"
    ),
  ]);

  const [created] = await db
    .insert(budgets)
    .values({
      id: crypto.randomUUID(),
      companyId,
      departmentId: data.departmentId,
      costCenterId: data.costCenterId,
      financialYear: data.financialYear,
      allocatedAmount: String(data.allocatedAmount),
      isActive: data.isActive,
      createdBy: userId,
    })
    .returning();

  return created;
}

export async function updateBudget(
  companyId: string,
  id: string,
  data: UpdateBudgetInput
) {
  const [updated] = await db
    .update(budgets)
    .set({
      ...(data.allocatedAmount !== undefined && {
        allocatedAmount: String(data.allocatedAmount),
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(and(eq(budgets.id, id), eq(budgets.companyId, companyId)))
    .returning();

  if (!updated) throw AppError.notFound("Budget not found");
  return updated;
}
