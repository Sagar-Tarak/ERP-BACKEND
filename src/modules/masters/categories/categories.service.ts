import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { itemCategories } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./categories.schema";

export async function listCategories(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean; parentId?: string }
) {
  const conditions = [
    eq(itemCategories.companyId, companyId),
    isNull(itemCategories.deletedAt),
  ];
  if (opts.activeOnly) {
    conditions.push(eq(itemCategories.isActive, true));
  }
  if (opts.parentId) {
    conditions.push(eq(itemCategories.parentId, opts.parentId));
  }
  const searchFilter = buildSearchFilter(
    opts.search,
    itemCategories.name,
    itemCategories.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(itemCategories)
    .where(and(...conditions))
    .orderBy(asc(itemCategories.name));
}

export async function createCategory(
  companyId: string,
  data: CreateCategoryInput
) {
  await assertBelongsToCompany(
    itemCategories,
    data.parentId,
    companyId,
    "Parent category"
  );

  const [created] = await db
    .insert(itemCategories)
    .values({
      id: crypto.randomUUID(),
      companyId,
      name: data.name,
      code: data.code,
      parentId: data.parentId ?? null,
      description: data.description,
      isActive: data.isActive,
    })
    .returning();

  return created;
}

export async function updateCategory(
  companyId: string,
  id: string,
  data: UpdateCategoryInput
) {
  if (data.parentId === id) {
    throw AppError.badRequest("A category cannot be its own parent");
  }
  await assertBelongsToCompany(
    itemCategories,
    data.parentId,
    companyId,
    "Parent category"
  );

  const [updated] = await db
    .update(itemCategories)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(itemCategories.id, id),
        eq(itemCategories.companyId, companyId),
        isNull(itemCategories.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Category not found");
  return updated;
}

export async function deleteCategory(companyId: string, id: string) {
  const [deleted] = await db
    .update(itemCategories)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(itemCategories.id, id),
        eq(itemCategories.companyId, companyId),
        isNull(itemCategories.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Category not found");
  return deleted;
}
