import { prisma } from "../../../db/prisma";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  SupplierAddressInput,
  SupplierContactInput,
  UpsertSupplierItemInput,
} from "./suppliers.schema";

export async function addContact(
  companyId: string,
  supplierId: string,
  data: SupplierContactInput,
) {
  await findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier");

  return prisma.supplierContacts.create({
    data: {
      id: crypto.randomUUID(),
      supplierId,
      name: data.name,
      designation: data.designation,
      email: data.email,
      phone: data.phone,
      isPrimary: data.isPrimary,
    },
  });
}

export async function removeContact(
  companyId: string,
  supplierId: string,
  contactId: string,
) {
  await findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier");

  const existing = await prisma.supplierContacts.findFirst({
    where: { id: contactId, supplierId },
  });
  if (!existing) throw AppError.notFound("Contact not found");

  return prisma.supplierContacts.delete({ where: { id: contactId } });
}

export async function addAddress(
  companyId: string,
  supplierId: string,
  data: SupplierAddressInput,
) {
  await findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier");

  return prisma.supplierAddresses.create({
    data: {
      id: crypto.randomUUID(),
      supplierId,
      ...data,
    },
  });
}

export async function removeAddress(
  companyId: string,
  supplierId: string,
  addressId: string,
) {
  await findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier");

  const existing = await prisma.supplierAddresses.findFirst({
    where: { id: addressId, supplierId },
  });
  if (!existing) throw AppError.notFound("Address not found");

  return prisma.supplierAddresses.delete({ where: { id: addressId } });
}

export async function upsertSupplierItem(
  companyId: string,
  supplierId: string,
  data: UpsertSupplierItemInput,
) {
  await Promise.all([
    findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier"),
    assertBelongsToCompany("items", data.itemId, companyId, "Item"),
  ]);

  const payload = {
    supplierItemCode: data.supplierItemCode,
    supplierItemName: data.supplierItemName,
    lastPrice:
      data.lastPrice !== undefined ? String(data.lastPrice) : undefined,
    minOrderQuantity:
      data.minOrderQuantity !== undefined
        ? String(data.minOrderQuantity)
        : undefined,
    leadTimeDays: data.leadTimeDays,
    isPreferred: data.isPreferred,
    isActive: data.isActive,
  };

  const record = await prisma.supplierItems.upsert({
    where: { supplierId_itemId: { supplierId, itemId: data.itemId } },
    create: {
      id: crypto.randomUUID(),
      supplierId,
      itemId: data.itemId,
      ...payload,
    },
    update: { ...payload, updatedAt: new Date() },
  });

  return serializeRow(record);
}

export async function removeSupplierItem(
  companyId: string,
  supplierId: string,
  itemId: string,
) {
  await findTenantRecordOrThrow("suppliers", supplierId, companyId, "Supplier");

  const existing = await prisma.supplierItems.findUnique({
    where: { supplierId_itemId: { supplierId, itemId } },
  });
  if (!existing) throw AppError.notFound("Supplier item mapping not found");

  const deleted = await prisma.supplierItems.delete({
    where: { id: existing.id },
  });
  return serializeRow(deleted);
}
