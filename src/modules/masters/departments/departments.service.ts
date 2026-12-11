import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { departments } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertUserInCompany } from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateDepartmentInput,
  UpdateDepartmentInput,
} from "./departments.schema";

export async function listDepartments(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean }
) {
  const conditions = [
    eq(departments.companyId, companyId),
    isNull(departments.deletedAt),
  ];
  if (opts.activeOnly) {
    conditions.push(eq(departments.isActive, true));
  }
  const searchFilter = buildSearchFilter(
    opts.search,
    departments.name,
    departments.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(departments)
    .where(and(...conditions))
    .orderBy(asc(departments.name));
}

export async function createDepartment(
  companyId: string,
  data: CreateDepartmentInput
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");
  const code = await codeGenerationService.next(companyId, "DEPARTMENT");

  const [created] = await db
    .insert(departments)
    .values({
      id: crypto.randomUUID(),
      companyId,
      code,
      name: data.name,
      headUserId: data.headUserId,
      isActive: data.isActive,
    })
    .returning();

  return created;
}

export async function updateDepartment(
  companyId: string,
  id: string,
  data: UpdateDepartmentInput
) {
  await assertUserInCompany(data.headUserId, companyId, "Department head");

  const [updated] = await db
    .update(departments)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(departments.id, id),
        eq(departments.companyId, companyId),
        isNull(departments.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Department not found");
  return updated;
}

export async function deleteDepartment(companyId: string, id: string) {
  const [deleted] = await db
    .update(departments)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(departments.id, id),
        eq(departments.companyId, companyId),
        isNull(departments.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Department not found");
  return deleted;
}
