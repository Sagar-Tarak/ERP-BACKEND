import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import {
  items,
  paymentTerms,
  supplierAddresses,
  supplierContacts,
  supplierItems,
  suppliers,
} from "../../../db/schema/masters";
import { ledgerAccounts } from "../../../db/schema/accounting";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateSupplierInput,
  SupplierAddressInput,
  SupplierContactInput,
  UpdateSupplierInput,
  UpsertSupplierItemInput,
} from "./suppliers.schema";

async function assertSupplierExists(companyId: string, supplierId: string) {
  const [row] = await db
    .select()
    .from(suppliers)
    .where(
      and(
        eq(suppliers.id, supplierId),
        eq(suppliers.companyId, companyId),
        isNull(suppliers.deletedAt)
      )
    )
    .limit(1);

  if (!row) throw AppError.notFound("Supplier not found");
  return row;
}

export async function listSuppliers(
  companyId: string,
  opts: {
    search?: string;
    status?: "active" | "inactive" | "blacklisted";
    limit: number;
    offset: number;
  }
) {
  const conditions = [
    eq(suppliers.companyId, companyId),
    isNull(suppliers.deletedAt),
  ];
  if (opts.status) conditions.push(eq(suppliers.status, opts.status));

  const searchFilter = buildSearchFilter(
    opts.search,
    suppliers.name,
    suppliers.code,
    suppliers.email,
    suppliers.taxNumber
  );
  if (searchFilter) conditions.push(searchFilter);

  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(suppliers)
      .where(where)
      .orderBy(asc(suppliers.name))
      .limit(opts.limit)
      .offset(opts.offset),
    db.select({ total: count() }).from(suppliers).where(where),
  ]);

  return { rows, total };
}

export async function getSupplierById(companyId: string, id: string) {
  const supplier = await assertSupplierExists(companyId, id);

  const [contacts, addresses, items] = await Promise.all([
    db
      .select()
      .from(supplierContacts)
      .where(eq(supplierContacts.supplierId, id)),
    db
      .select()
      .from(supplierAddresses)
      .where(eq(supplierAddresses.supplierId, id)),
    db.select().from(supplierItems).where(eq(supplierItems.supplierId, id)),
  ]);

  return { ...supplier, contacts, addresses, items };
}

export async function createSupplier(
  companyId: string,
  userId: string,
  data: CreateSupplierInput
) {
  await Promise.all([
    assertBelongsToCompany(
      paymentTerms,
      data.paymentTermsId,
      companyId,
      "Payment term"
    ),
    assertBelongsToCompany(
      ledgerAccounts,
      data.payableAccountId,
      companyId,
      "Payable account"
    ),
  ]);

  const supplierId = crypto.randomUUID();

  return db.transaction(async (tx) => {
    const code = await codeGenerationService.next(
      companyId,
      "SUPPLIER",
      { executor: tx }
    );
    const [created] = await tx
      .insert(suppliers)
      .values({
        id: supplierId,
        companyId,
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
        customFields: data.customFields,
        createdBy: userId,
      })
      .returning();

    if (data.contacts && data.contacts.length > 0) {
      await tx.insert(supplierContacts).values(
        data.contacts.map((c) => ({
          id: crypto.randomUUID(),
          supplierId,
          ...c,
        }))
      );
    }

    if (data.addresses && data.addresses.length > 0) {
      await tx.insert(supplierAddresses).values(
        data.addresses.map((a) => ({
          id: crypto.randomUUID(),
          supplierId,
          ...a,
        }))
      );
    }

    return created;
  });
}

export async function updateSupplier(
  companyId: string,
  id: string,
  data: UpdateSupplierInput
) {
  await Promise.all([
    assertBelongsToCompany(
      paymentTerms,
      data.paymentTermsId,
      companyId,
      "Payment term"
    ),
    assertBelongsToCompany(
      ledgerAccounts,
      data.payableAccountId,
      companyId,
      "Payable account"
    ),
  ]);

  const [updated] = await db
    .update(suppliers)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.website !== undefined && { website: data.website }),
      ...(data.taxNumber !== undefined && { taxNumber: data.taxNumber }),
      ...(data.paymentTermsId !== undefined && {
        paymentTermsId: data.paymentTermsId,
      }),
      ...(data.paymentTerms !== undefined && {
        paymentTerms: data.paymentTerms,
      }),
      ...(data.creditLimit !== undefined && {
        creditLimit: String(data.creditLimit),
      }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.blacklistReason !== undefined && {
        blacklistReason: data.blacklistReason,
      }),
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.customFields !== undefined && { customFields: data.customFields }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(suppliers.id, id),
        eq(suppliers.companyId, companyId),
        isNull(suppliers.deletedAt)
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Supplier not found");
  return updated;
}

export async function deleteSupplier(companyId: string, id: string) {
  const [deleted] = await db
    .update(suppliers)
    .set({
      deletedAt: new Date(),
      status: "inactive",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(suppliers.id, id),
        eq(suppliers.companyId, companyId),
        isNull(suppliers.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Supplier not found");
  return deleted;
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function addContact(
  companyId: string,
  supplierId: string,
  data: SupplierContactInput
) {
  await assertSupplierExists(companyId, supplierId);

  const [created] = await db
    .insert(supplierContacts)
    .values({
      id: crypto.randomUUID(),
      supplierId,
      ...data,
    })
    .returning();

  return created;
}

export async function removeContact(
  companyId: string,
  supplierId: string,
  contactId: string
) {
  await assertSupplierExists(companyId, supplierId);

  const [deleted] = await db
    .delete(supplierContacts)
    .where(
      and(
        eq(supplierContacts.id, contactId),
        eq(supplierContacts.supplierId, supplierId)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Contact not found");
  return deleted;
}

// ─── Addresses ────────────────────────────────────────────────────────────────

export async function addAddress(
  companyId: string,
  supplierId: string,
  data: SupplierAddressInput
) {
  await assertSupplierExists(companyId, supplierId);

  const [created] = await db
    .insert(supplierAddresses)
    .values({
      id: crypto.randomUUID(),
      supplierId,
      ...data,
    })
    .returning();

  return created;
}

export async function removeAddress(
  companyId: string,
  supplierId: string,
  addressId: string
) {
  await assertSupplierExists(companyId, supplierId);

  const [deleted] = await db
    .delete(supplierAddresses)
    .where(
      and(
        eq(supplierAddresses.id, addressId),
        eq(supplierAddresses.supplierId, supplierId)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Address not found");
  return deleted;
}

// ─── Supplier Items ───────────────────────────────────────────────────────────

export async function upsertSupplierItem(
  companyId: string,
  supplierId: string,
  data: UpsertSupplierItemInput
) {
  await Promise.all([
    assertSupplierExists(companyId, supplierId),
    assertBelongsToCompany(items, data.itemId, companyId, "Item"),
  ]);

  const [record] = await db
    .insert(supplierItems)
    .values({
      id: crypto.randomUUID(),
      supplierId,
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
    })
    .onConflictDoUpdate({
      target: [supplierItems.supplierId, supplierItems.itemId],
      set: {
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
    })
    .returning();

  return record;
}

export async function removeSupplierItem(
  companyId: string,
  supplierId: string,
  itemId: string
) {
  await assertSupplierExists(companyId, supplierId);

  const [deleted] = await db
    .delete(supplierItems)
    .where(
      and(
        eq(supplierItems.supplierId, supplierId),
        eq(supplierItems.itemId, itemId)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Supplier item mapping not found");
  return deleted;
}
