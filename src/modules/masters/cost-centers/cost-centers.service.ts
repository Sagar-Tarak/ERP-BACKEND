import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { costCenters, departments } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from "./cost-centers.schema";

export async function listCostCenters(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean; departmentId?: string }
) {
  const conditions = [
    eq(costCenters.companyId, companyId),
    isNull(costCenters.deletedAt),
  ];
  if (opts.activeOnly) {
    conditions.push(eq(costCenters.isActive, true));
  }
  if (opts.departmentId) {
    conditions.push(eq(costCenters.departmentId, opts.departmentId));
  }
  const searchFilter = buildSearchFilter(
    opts.search,
    costCenters.name,
    costCenters.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(costCenters)
    .where(and(...conditions))
    .orderBy(asc(costCenters.name));
}

export async function createCostCenter(
  companyId: string,
  data: CreateCostCenterInput
) {
  await assertBelongsToCompany(
    departments,
    data.departmentId,
    companyId,
    "Department"
  );
  const code = await codeGenerationService.next(companyId, "COST_CENTER");

  const [created] = await db
    .insert(costCenters)
    .values({
      id: crypto.randomUUID(),
      companyId,
      code,
      name: data.name,
      departmentId: data.departmentId,
      isActive: data.isActive,
    })
    .returning();

  return created;
}

export async function updateCostCenter(
  companyId: string,
  id: string,
  data: UpdateCostCenterInput
) {
  await assertBelongsToCompany(
    departments,
    data.departmentId,
    companyId,
    "Department"
  );

  const [updated] = await db
    .update(costCenters)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(costCenters.id, id),
        eq(costCenters.companyId, companyId),
        isNull(costCenters.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Cost center not found");
  return updated;
}

export async function deleteCostCenter(companyId: string, id: string) {
  const [deleted] = await db
    .update(costCenters)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(costCenters.id, id),
        eq(costCenters.companyId, companyId),
        isNull(costCenters.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Cost center not found");
  return deleted;
}
