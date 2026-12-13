import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import { categoriesQueryConfig } from "./categories.query.config";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./categories.schema";

export async function listCategories(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(categoriesQueryConfig, companyId, query);
  return rows;
}

export async function lookupCategories(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("itemCategories", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  });
}

export async function getCategoryById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "itemCategories",
    id,
    companyId,
    "Category",
  );
  return serializeRow(record);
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
  if (data.code) {
    await assertUniqueInCompany(
      "itemCategories",
      companyId,
      "code",
      data.code,
      undefined,
      `Category '${data.code}'`,
    );
  }

  return prisma.itemCategories.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      name: data.name,
      code: data.code,
      parentId: data.parentId ?? null,
      description: data.description,
      itemType: data.itemType,
      minEstimatedPrice: data.minEstimatedPrice,
      maxEstimatedPrice: data.maxEstimatedPrice,
      isActive: data.isActive,
    },
  });
}

export async function updateCategory(
  companyId: string,
  id: string,
  data: UpdateCategoryInput,
) {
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
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "itemCategories",
      companyId,
      "code",
      data.code,
      id,
      `Category '${data.code}'`,
    );
  }

  return prisma.itemCategories.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteCategory(companyId: string, id: string) {
  return softDeleteTenantRecord("itemCategories", id, companyId, "Category", {
    extraData: { updatedAt: new Date() },
  });
}
