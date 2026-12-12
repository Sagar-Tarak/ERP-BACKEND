import { prisma } from "../../../db/prisma";
import type { Prisma, itemCategories } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./categories.schema";

export async function listCategories(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    parentId?: string;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.itemCategoriesWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(opts.parentId ? { parentId: opts.parentId } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.itemCategories.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: { name: "asc" },
  });
  return rows;
}

export async function createCategory(
  companyId: string,
  data: CreateCategoryInput,
) {
  await assertBelongsToCompany(
    "itemCategories",
    data.parentId,
    companyId,
    "Parent category",
  );

  const created = await prisma.itemCategories.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      name: data.name,
      code: data.code,
      parentId: data.parentId ?? null,
      description: data.description,
      isActive: data.isActive,
    },
  });

  return created;
}

export async function updateCategory(
  companyId: string,
  id: string,
  data: UpdateCategoryInput,
) {
  if (data.code !== undefined) {
    const duplicate = await prisma.itemCategories.findFirst({
      where: {
        companyId: companyId,
        deletedAt: null,
        code: data.code,
        id: { not: id },
      },
      select: { id: true },
    });
    if (duplicate) throw AppError.conflict("Category code already exists");
  }

  if (data.parentId === id) {
    throw AppError.badRequest("A category cannot be its own parent");
  }
  await assertBelongsToCompany(
    "itemCategories",
    data.parentId,
    companyId,
    "Parent category",
  );

  await findTenantRecordOrThrow("itemCategories", id, companyId, "Category");

  const updated = await prisma.itemCategories.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return updated;
}

export async function deleteCategory(companyId: string, id: string) {
  await findTenantRecordOrThrow("itemCategories", id, companyId, "Category");

  const deleted = await prisma.itemCategories.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return deleted;
}
