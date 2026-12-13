import { prisma } from "../../../db/prisma";
import { Prisma } from "../../../generated/prisma/client";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { itemsQueryConfig } from "./items.query.config";
import type { CreateItemInput, UpdateItemInput } from "./items.schema";

export async function listItems(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(itemsQueryConfig, companyId, query);
}

export async function lookupItems(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("items", companyId, query, {
    select: { id: true, name: true, code: true, type: true },
    searchFields: ["name", "code"],
  });
}

export async function getItemById(companyId: string, id: string) {
  const row = await prisma.items.findFirst({
    where: { id, companyId, deletedAt: null },
  });
  if (!row) throw AppError.notFound("Item not found");
  return serializeRow(row);
}

async function assertItemReferences(
  companyId: string,
  data: Partial<CreateItemInput>,
) {
  await Promise.all([
    assertBelongsToCompany("hsnCodes", data.hsnCodeId, companyId, "HSN code"),
    assertBelongsToCompany("sacCodes", data.sacCodeId, companyId, "SAC code"),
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
}

export async function createItem(
  companyId: string,
  userId: string,
  data: CreateItemInput,
) {
  await assertItemReferences(companyId, data);
  const code = await generateNextCode(companyId, "ITEM");

  const created = await prisma.items.create({
    data: {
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
        data.standardPrice !== undefined
          ? String(data.standardPrice)
          : undefined,
      minOrderQuantity:
        data.minOrderQuantity !== undefined
          ? String(data.minOrderQuantity)
          : undefined,
      leadTimeDays: data.leadTimeDays,
      hsnCode: data.hsnCode,
      hsnCodeId: data.hsnCodeId,
      sacCodeId: data.sacCodeId,
      isSerialNumberRequired: data.isSerialNumberRequired,
      qtyPerPackage:
        data.qtyPerPackage == null
          ? data.qtyPerPackage
          : new Prisma.Decimal(data.qtyPerPackage),
      maxOrderQuantity:
        data.maxOrderQuantity == null
          ? data.maxOrderQuantity
          : new Prisma.Decimal(data.maxOrderQuantity),
      reorderLevel:
        data.reorderLevel == null
          ? data.reorderLevel
          : new Prisma.Decimal(data.reorderLevel),
      barcode: data.barcode,
      customFields: data.customFields as Prisma.InputJsonValue | undefined,
      isActive: data.isActive,
      createdBy: userId,
    },
  });

  return serializeRow(created);
}

export async function updateItem(
  companyId: string,
  id: string,
  data: UpdateItemInput,
) {
  await assertItemReferences(companyId, data);
  await findTenantRecordOrThrow("items", id, companyId, "Item");

  const updated = await prisma.items.update({
    where: { id },
    data: {
      ...data,
      qtyPerPackage:
        data.qtyPerPackage == null
          ? data.qtyPerPackage
          : new Prisma.Decimal(data.qtyPerPackage),
      maxOrderQuantity:
        data.maxOrderQuantity == null
          ? data.maxOrderQuantity
          : new Prisma.Decimal(data.maxOrderQuantity),
      reorderLevel:
        data.reorderLevel == null
          ? data.reorderLevel
          : new Prisma.Decimal(data.reorderLevel),
      standardPrice:
        data.standardPrice !== undefined
          ? String(data.standardPrice)
          : undefined,
      minOrderQuantity:
        data.minOrderQuantity !== undefined
          ? String(data.minOrderQuantity)
          : undefined,
      customFields: data.customFields as Prisma.InputJsonValue | undefined,
      updatedAt: new Date(),
    },
  });

  return serializeRow(updated);
}

export async function deleteItem(companyId: string, id: string) {
  const deleted = await softDeleteTenantRecord("items", id, companyId, "Item", {
    extraData: { updatedAt: new Date() },
  });
  return serializeRow(deleted as Record<string, unknown>);
}
