import { prisma } from "../../../db/prisma";
import { Prisma, type items } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type { CreateItemInput, UpdateItemInput } from "./items.schema";

function mapItem(row: items) {
  return {
    id: row.id,
    companyId: row.companyId,
    code: row.code,
    name: row.name,
    description: row.description,
    type: row.type,
    categoryId: row.categoryId,
    uomId: row.uomId,
    taxRateId: row.taxRateId,
    taxGroupId: row.taxGroupId,
    purchaseAccountId: row.purchaseAccountId,
    standardPrice: row.standardPrice?.toString() ?? null,
    minOrderQuantity: row.minOrderQuantity?.toString() ?? null,
    leadTimeDays: row.leadTimeDays,
    hsnCode: row.hsnCode,
    barcode: row.barcode,
    customFields: row.customFields,
    isActive: row.isActive,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export async function listItems(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    categoryId?: string;
    type?: "product" | "service" | "asset";
    limit: number;
    sortOrder?: "asc" | "desc";
    offset: number;
  },
) {
  const orFilter = buildSearchFilter(
    opts.search,
    "name",
    "code",
    "hsnCode",
    "barcode",
  );
  const where: Prisma.itemsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(opts.categoryId ? { categoryId: opts.categoryId } : {}),
    ...(opts.type ? { type: opts.type } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.items.findMany({
      where,
      orderBy: { name: opts.sortOrder ?? "asc" },
      take: opts.limit,
      skip: opts.offset,
    }),
    prisma.items.count({ where }),
  ]);

  return { rows: rows.map(mapItem), total };
}

export async function getItemById(companyId: string, id: string) {
  const row = await prisma.items.findFirst({
    where: { id, companyId: companyId, deletedAt: null },
  });

  if (!row) throw AppError.notFound("Item not found");
  return mapItem(row);
}

export async function createItem(
  companyId: string,
  userId: string,
  data: CreateItemInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "itemCategories",
      data.categoryId,
      companyId,
      "Category",
    ),
    assertBelongsToCompany("unitsOfMeasure", data.uomId, companyId, "UOM"),
    assertBelongsToCompany("taxRates", data.taxRateId, companyId, "Tax rate"),
    assertBelongsToCompany(
      "taxGroups",
      data.taxGroupId,
      companyId,
      "Tax group",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.purchaseAccountId,
      companyId,
      "Purchase account",
    ),
  ]);

  const code = await codeGenerationService.next(companyId, "ITEM");

  const created = await prisma.items.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      code,
      name: data.name,
      description: data.description,
      type: data.type,
      categoryId: data.categoryId ?? null,
      uomId: data.uomId ?? null,
      taxRateId: data.taxRateId ?? null,
      taxGroupId: data.taxGroupId ?? null,
      purchaseAccountId: data.purchaseAccountId ?? null,
      standardPrice:
        data.standardPrice !== undefined
          ? String(data.standardPrice)
          : undefined,
      minOrderQuantity:
        data.minOrderQuantity !== undefined
          ? String(data.minOrderQuantity)
          : undefined,
      leadTimeDays: data.leadTimeDays,
      hsnCode: data.hsnCode,
      barcode: data.barcode,
      customFields:
        data.customFields === undefined
          ? undefined
          : (data.customFields as Prisma.InputJsonValue),
      isActive: data.isActive,
      createdBy: userId,
    },
  });

  return mapItem(created);
}

export async function updateItem(
  companyId: string,
  id: string,
  data: UpdateItemInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "itemCategories",
      data.categoryId,
      companyId,
      "Category",
    ),
    assertBelongsToCompany("unitsOfMeasure", data.uomId, companyId, "UOM"),
    assertBelongsToCompany("taxRates", data.taxRateId, companyId, "Tax rate"),
    assertBelongsToCompany(
      "taxGroups",
      data.taxGroupId,
      companyId,
      "Tax group",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.purchaseAccountId,
      companyId,
      "Purchase account",
    ),
  ]);

  await findTenantRecordOrThrow("items", id, companyId, "Item");

  const updated = await prisma.items.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.uomId !== undefined ? { uomId: data.uomId } : {}),
      ...(data.taxRateId !== undefined ? { taxRateId: data.taxRateId } : {}),
      ...(data.taxGroupId !== undefined ? { taxGroupId: data.taxGroupId } : {}),
      ...(data.purchaseAccountId !== undefined
        ? { purchaseAccountId: data.purchaseAccountId }
        : {}),
      ...(data.standardPrice !== undefined
        ? { standardPrice: String(data.standardPrice) }
        : {}),
      ...(data.minOrderQuantity !== undefined
        ? { minOrderQuantity: String(data.minOrderQuantity) }
        : {}),
      ...(data.leadTimeDays !== undefined
        ? { leadTimeDays: data.leadTimeDays }
        : {}),
      ...(data.hsnCode !== undefined ? { hsnCode: data.hsnCode } : {}),
      ...(data.barcode !== undefined ? { barcode: data.barcode } : {}),
      ...(data.customFields !== undefined
        ? { customFields: data.customFields as Prisma.InputJsonValue }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    },
  });

  return mapItem(updated);
}

export async function deleteItem(companyId: string, id: string) {
  await findTenantRecordOrThrow("items", id, companyId, "Item");

  const deleted = await prisma.items.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false, updatedAt: new Date() },
  });

  return mapItem(deleted);
}
