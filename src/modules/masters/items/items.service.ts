import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import {
  itemCategories,
  items,
  taxGroups,
  taxRates,
  unitsOfMeasure,
} from "../../../db/schema/masters";
import { ledgerAccounts } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type { CreateItemInput, UpdateItemInput } from "./items.schema";

export async function listItems(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    categoryId?: string;
    type?: "product" | "service" | "asset";
    limit: number;
    offset: number;
  }
) {
  const conditions = [eq(items.companyId, companyId), isNull(items.deletedAt)];

  if (opts.activeOnly) conditions.push(eq(items.isActive, true));
  if (opts.categoryId) conditions.push(eq(items.categoryId, opts.categoryId));
  if (opts.type) conditions.push(eq(items.type, opts.type));

  const searchFilter = buildSearchFilter(
    opts.search,
    items.name,
    items.code,
    items.hsnCode,
    items.barcode
  );
  if (searchFilter) conditions.push(searchFilter);

  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(items)
      .where(where)
      .orderBy(asc(items.name))
      .limit(opts.limit)
      .offset(opts.offset),
    db.select({ total: count() }).from(items).where(where),
  ]);

  return { rows, total };
}

export async function getItemById(companyId: string, id: string) {
  const [row] = await db
    .select()
    .from(items)
    .where(
      and(eq(items.id, id), eq(items.companyId, companyId), isNull(items.deletedAt))
    )
    .limit(1);

  if (!row) throw AppError.notFound("Item not found");
  return row;
}

export async function createItem(
  companyId: string,
  userId: string,
  data: CreateItemInput
) {
  await Promise.all([
    assertBelongsToCompany(itemCategories, data.categoryId, companyId, "Category"),
    assertBelongsToCompany(unitsOfMeasure, data.uomId, companyId, "UOM"),
    assertBelongsToCompany(taxRates, data.taxRateId, companyId, "Tax rate"),
    assertBelongsToCompany(taxGroups, data.taxGroupId, companyId, "Tax group"),
    assertBelongsToCompany(ledgerAccounts, data.purchaseAccountId, companyId, "Purchase account"),
  ]);

  const code = await codeGenerationService.next(companyId, "ITEM");

  const [created] = await db
    .insert(items)
    .values({
      id: crypto.randomUUID(),
      companyId,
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
        data.standardPrice !== undefined ? String(data.standardPrice) : undefined,
      minOrderQuantity:
        data.minOrderQuantity !== undefined
          ? String(data.minOrderQuantity)
          : undefined,
      leadTimeDays: data.leadTimeDays,
      hsnCode: data.hsnCode,
      barcode: data.barcode,
      customFields: data.customFields,
      isActive: data.isActive,
      createdBy: userId,
    })
    .returning();

  return created;
}

export async function updateItem(
  companyId: string,
  id: string,
  data: UpdateItemInput
) {
  await Promise.all([
    assertBelongsToCompany(itemCategories, data.categoryId, companyId, "Category"),
    assertBelongsToCompany(unitsOfMeasure, data.uomId, companyId, "UOM"),
    assertBelongsToCompany(taxRates, data.taxRateId, companyId, "Tax rate"),
    assertBelongsToCompany(taxGroups, data.taxGroupId, companyId, "Tax group"),
    assertBelongsToCompany(ledgerAccounts, data.purchaseAccountId, companyId, "Purchase account"),
  ]);

  const [updated] = await db
    .update(items)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      ...(data.uomId !== undefined && { uomId: data.uomId }),
      ...(data.taxRateId !== undefined && { taxRateId: data.taxRateId }),
      ...(data.taxGroupId !== undefined && { taxGroupId: data.taxGroupId }),
      ...(data.purchaseAccountId !== undefined && {
        purchaseAccountId: data.purchaseAccountId,
      }),
      ...(data.standardPrice !== undefined && {
        standardPrice: String(data.standardPrice),
      }),
      ...(data.minOrderQuantity !== undefined && {
        minOrderQuantity: String(data.minOrderQuantity),
      }),
      ...(data.leadTimeDays !== undefined && { leadTimeDays: data.leadTimeDays }),
      ...(data.hsnCode !== undefined && { hsnCode: data.hsnCode }),
      ...(data.barcode !== undefined && { barcode: data.barcode }),
      ...(data.customFields !== undefined && { customFields: data.customFields }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(
      and(eq(items.id, id), eq(items.companyId, companyId), isNull(items.deletedAt))
    )
    .returning();

  if (!updated) throw AppError.notFound("Item not found");
  return updated;
}

export async function deleteItem(companyId: string, id: string) {
  const [deleted] = await db
    .update(items)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(eq(items.id, id), eq(items.companyId, companyId), isNull(items.deletedAt))
    )
    .returning();

  if (!deleted) throw AppError.notFound("Item not found");
  return deleted;
}
