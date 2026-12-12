import { prisma } from "../../../db/prisma";
import {
  Prisma,
  type supplierAddresses,
  type supplierContacts,
  type supplierItems,
  type suppliers,
} from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
} from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateSupplierInput,
  SupplierAddressInput,
  SupplierContactInput,
  UpdateSupplierInput,
  UpsertSupplierItemInput,
} from "./suppliers.schema";

function mapSupplier(row: suppliers) {
  return {
    id: row.id,
    companyId: row.companyId,
    code: row.code,
    name: row.name,
    email: row.email,
    phone: row.phone,
    website: row.website,
    taxNumber: row.taxNumber,
    paymentTermsId: row.paymentTermsId,
    payableAccountId: row.payableAccountId,
    paymentTerms: row.paymentTerms,
    creditLimit: row.creditLimit?.toString() ?? null,
    status: row.status,
    blacklistReason: row.blacklistReason,
    rating: row.rating?.toString() ?? null,
    notes: row.notes,
    customFields: row.customFields,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

function mapContact(row: supplierContacts) {
  return {
    id: row.id,
    supplierId: row.supplierId,
    name: row.name,
    designation: row.designation,
    email: row.email,
    phone: row.phone,
    isPrimary: row.isPrimary,
    createdAt: row.createdAt,
  };
}

function mapSupplierItem(row: supplierItems) {
  return {
    id: row.id,
    supplierId: row.supplierId,
    itemId: row.itemId,
    supplierItemCode: row.supplierItemCode,
    supplierItemName: row.supplierItemName,
    lastPrice: row.lastPrice?.toString() ?? null,
    minOrderQuantity: row.minOrderQuantity?.toString() ?? null,
    leadTimeDays: row.leadTimeDays,
    isPreferred: row.isPreferred,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function assertSupplierExists(companyId: string, supplierId: string) {
  const row = await prisma.suppliers.findFirst({
    where: { id: supplierId, companyId: companyId, deletedAt: null },
  });

  if (!row) throw AppError.notFound("Supplier not found");
  return row;
}

export async function listSuppliers(
  companyId: string,
  opts: {
    search?: string;
    status?: "active" | "inactive" | "blacklisted";
    limit: number;
    sortOrder?: "asc" | "desc";
    offset: number;
  },
) {
  const orFilter = buildSearchFilter(
    opts.search,
    "name",
    "code",
    "email",
    "taxNumber",
  );
  const where: Prisma.suppliersWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.status ? { status: opts.status } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.suppliers.findMany({
      where,
      orderBy: { name: opts.sortOrder ?? "asc" },
      take: opts.limit,
      skip: opts.offset,
    }),
    prisma.suppliers.count({ where }),
  ]);

  return { rows: rows.map(mapSupplier), total };
}

export async function getSupplierById(companyId: string, id: string) {
  const supplier = await assertSupplierExists(companyId, id);

  const [contacts, addresses, supplierItems] = await Promise.all([
    prisma.supplierContacts.findMany({ where: { supplierId: id } }),
    prisma.supplierAddresses.findMany({ where: { supplierId: id } }),
    prisma.supplierItems.findMany({ where: { supplierId: id } }),
  ]);

  return {
    ...mapSupplier(supplier),
    contacts: contacts.map(mapContact),
    addresses: addresses,
    items: supplierItems.map(mapSupplierItem),
  };
}

export async function createSupplier(
  companyId: string,
  userId: string,
  data: CreateSupplierInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "paymentTerms",
      data.paymentTermsId,
      companyId,
      "Payment term",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.payableAccountId,
      companyId,
      "Payable account",
    ),
  ]);

  const supplierId = crypto.randomUUID();

  const created = await prisma.$transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "SUPPLIER", {
      executor: tx,
    });
    const supplier = await tx.suppliers.create({
      data: {
        id: supplierId,
        companyId: companyId,
        code,
        name: data.name,
        email: data.email,
        phone: data.phone,
        website: data.website,
        taxNumber: data.taxNumber,
        paymentTermsId: data.paymentTermsId ?? null,
        payableAccountId: data.payableAccountId ?? null,
        paymentTerms: data.paymentTerms,
        creditLimit:
          data.creditLimit !== undefined ? String(data.creditLimit) : undefined,
        status: data.status,
        blacklistReason: data.blacklistReason,
        notes: data.notes,
        customFields:
          data.customFields === undefined
            ? undefined
            : (data.customFields as Prisma.InputJsonValue),
        createdBy: userId,
      },
    });

    if (data.contacts && data.contacts.length > 0) {
      await tx.supplierContacts.createMany({
        data: data.contacts.map((c) => ({
          id: crypto.randomUUID(),
          supplierId: supplierId,
          name: c.name,
          designation: c.designation,
          email: c.email,
          phone: c.phone,
          isPrimary: c.isPrimary,
        })),
      });
    }

    if (data.addresses && data.addresses.length > 0) {
      await tx.supplierAddresses.createMany({
        data: data.addresses.map((a) => ({
          id: crypto.randomUUID(),
          supplierId: supplierId,
          type: a.type,
          addressLine1: a.addressLine1,
          addressLine2: a.addressLine2,
          city: a.city,
          state: a.state,
          country: a.country,
          postalCode: a.postalCode,
          isDefault: a.isDefault,
        })),
      });
    }

    return supplier;
  });

  return mapSupplier(created);
}

export async function updateSupplier(
  companyId: string,
  id: string,
  data: UpdateSupplierInput,
) {
  await Promise.all([
    assertBelongsToCompany(
      "paymentTerms",
      data.paymentTermsId,
      companyId,
      "Payment term",
    ),
    assertBelongsToCompany(
      "ledgerAccounts",
      data.payableAccountId,
      companyId,
      "Payable account",
    ),
  ]);

  await findTenantRecordOrThrow("suppliers", id, companyId, "Supplier");

  const updated = await prisma.suppliers.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.email !== undefined ? { email: data.email } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.website !== undefined ? { website: data.website } : {}),
      ...(data.taxNumber !== undefined ? { taxNumber: data.taxNumber } : {}),
      ...(data.paymentTermsId !== undefined
        ? { paymentTermsId: data.paymentTermsId }
        : {}),
      ...(data.payableAccountId !== undefined
        ? { payableAccountId: data.payableAccountId }
        : {}),
      ...(data.paymentTerms !== undefined
        ? { paymentTerms: data.paymentTerms }
        : {}),
      ...(data.creditLimit !== undefined
        ? { creditLimit: String(data.creditLimit) }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.blacklistReason !== undefined
        ? { blacklistReason: data.blacklistReason }
        : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.customFields !== undefined
        ? { customFields: data.customFields as Prisma.InputJsonValue }
        : {}),
      updatedAt: new Date(),
    },
  });

  return mapSupplier(updated);
}

export async function deleteSupplier(companyId: string, id: string) {
  await findTenantRecordOrThrow("suppliers", id, companyId, "Supplier");

  const deleted = await prisma.suppliers.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      status: "inactive",
      updatedAt: new Date(),
    },
  });

  return mapSupplier(deleted);
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function addContact(
  companyId: string,
  supplierId: string,
  data: SupplierContactInput,
) {
  await assertSupplierExists(companyId, supplierId);

  const created = await prisma.supplierContacts.create({
    data: {
      id: crypto.randomUUID(),
      supplierId: supplierId,
      name: data.name,
      designation: data.designation,
      email: data.email,
      phone: data.phone,
      isPrimary: data.isPrimary,
    },
  });

  return mapContact(created);
}

export async function removeContact(
  companyId: string,
  supplierId: string,
  contactId: string,
) {
  await assertSupplierExists(companyId, supplierId);

  const existing = await prisma.supplierContacts.findFirst({
    where: { id: contactId, supplierId: supplierId },
  });
  if (!existing) throw AppError.notFound("Contact not found");

  const deleted = await prisma.supplierContacts.delete({
    where: { id: contactId },
  });

  return mapContact(deleted);
}

// ─── Addresses ────────────────────────────────────────────────────────────────

export async function addAddress(
  companyId: string,
  supplierId: string,
  data: SupplierAddressInput,
) {
  await assertSupplierExists(companyId, supplierId);

  const created = await prisma.supplierAddresses.create({
    data: {
      id: crypto.randomUUID(),
      supplierId: supplierId,
      type: data.type,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2,
      city: data.city,
      state: data.state,
      country: data.country,
      postalCode: data.postalCode,
      isDefault: data.isDefault,
    },
  });

  return created;
}

export async function removeAddress(
  companyId: string,
  supplierId: string,
  addressId: string,
) {
  await assertSupplierExists(companyId, supplierId);

  const existing = await prisma.supplierAddresses.findFirst({
    where: { id: addressId, supplierId: supplierId },
  });
  if (!existing) throw AppError.notFound("Address not found");

  const deleted = await prisma.supplierAddresses.delete({
    where: { id: addressId },
  });

  return deleted;
}

// ─── Supplier Items ───────────────────────────────────────────────────────────

export async function upsertSupplierItem(
  companyId: string,
  supplierId: string,
  data: UpsertSupplierItemInput,
) {
  await Promise.all([
    assertSupplierExists(companyId, supplierId),
    assertBelongsToCompany("items", data.itemId, companyId, "Item"),
  ]);

  const record = await prisma.supplierItems.upsert({
    where: {
      supplierId_itemId: {
        supplierId: supplierId,
        itemId: data.itemId,
      },
    },
    create: {
      id: crypto.randomUUID(),
      supplierId: supplierId,
      itemId: data.itemId,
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
    },
    update: {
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
      updatedAt: new Date(),
    },
  });

  return mapSupplierItem(record);
}

export async function removeSupplierItem(
  companyId: string,
  supplierId: string,
  itemId: string,
) {
  await assertSupplierExists(companyId, supplierId);

  const existing = await prisma.supplierItems.findUnique({
    where: {
      supplierId_itemId: {
        supplierId: supplierId,
        itemId: itemId,
      },
    },
  });
  if (!existing) throw AppError.notFound("Supplier item mapping not found");

  const deleted = await prisma.supplierItems.delete({
    where: { id: existing.id },
  });

  return mapSupplierItem(deleted);
}
