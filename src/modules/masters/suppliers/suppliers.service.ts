import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { Prisma } from "../../../generated/prisma/client";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow, serializeRows } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { suppliersQueryConfig } from "./suppliers.query.config";
import type {
  CreateSupplierInput,
  UpdateSupplierInput,
} from "./suppliers.schema";

export * from "./supplier-subresources.service";

async function assertSupplierRefs(
  companyId: string,
  data: Partial<CreateSupplierInput>,
) {
  await Promise.all([
    assertBelongsToCompany("states", data.stateId, companyId, "State"),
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
}

export async function listSuppliers(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(suppliersQueryConfig, companyId, query);
}

export async function lookupSuppliers(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("suppliers", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
    activeFilter: { status: "active" },
  });
}

export async function getSupplierById(companyId: string, id: string) {
  const supplier = await prisma.suppliers.findFirst({
    where: { id, companyId, deletedAt: null },
  });
  if (!supplier) throw AppError.notFound("Supplier not found");

  const [contacts, addresses, supplierItems] = await Promise.all([
    prisma.supplierContacts.findMany({ where: { supplierId: id } }),
    prisma.supplierAddresses.findMany({ where: { supplierId: id } }),
    prisma.supplierItems.findMany({ where: { supplierId: id } }),
  ]);

  return {
    ...serializeRow(supplier),
    contacts,
    addresses,
    items: serializeRows(supplierItems),
  };
}

export async function createSupplier(
  companyId: string,
  userId: string,
  data: CreateSupplierInput,
) {
  await assertSupplierRefs(companyId, data);
  const supplierId = crypto.randomUUID();
  const { contacts, addresses, customFields, creditLimit, ...fields } = data;

  const created = await runInTransaction(async (tx) => {
    const code = await generateNextCode(companyId, "SUPPLIER", {
      executor: tx,
    });
    const supplier = await tx.suppliers.create({
      data: {
        id: supplierId,
        companyId,
        code,
        ...fields,
        paymentTermsId: data.paymentTermsId ?? null,
        payableAccountId: data.payableAccountId ?? null,
        creditLimit:
          creditLimit !== undefined ? String(creditLimit) : undefined,
        customFields: customFields as Prisma.InputJsonValue | undefined,
        createdBy: userId,
      },
    });

    if (contacts?.length) {
      await tx.supplierContacts.createMany({
        data: contacts.map((c) => ({
          id: crypto.randomUUID(),
          supplierId,
          ...c,
        })),
      });
    }

    if (addresses?.length) {
      await tx.supplierAddresses.createMany({
        data: addresses.map((a) => ({
          id: crypto.randomUUID(),
          supplierId,
          ...a,
        })),
      });
    }

    return supplier;
  });

  return serializeRow(created);
}

export async function updateSupplier(
  companyId: string,
  id: string,
  data: UpdateSupplierInput,
) {
  await assertSupplierRefs(companyId, data);
  await findTenantRecordOrThrow("suppliers", id, companyId, "Supplier");

  const { customFields, creditLimit, ...fields } = data;
  const updated = await prisma.suppliers.update({
    where: { id },
    data: {
      ...fields,
      ...(creditLimit !== undefined
        ? { creditLimit: String(creditLimit) }
        : {}),
      ...(customFields !== undefined
        ? { customFields: customFields as Prisma.InputJsonValue }
        : {}),
      updatedAt: new Date(),
    },
  });

  return serializeRow(updated);
}

export async function deleteSupplier(companyId: string, id: string) {
  const deleted = await softDeleteTenantRecord(
    "suppliers",
    id,
    companyId,
    "Supplier",
    { extraData: { status: "inactive", updatedAt: new Date() } },
  );
  return serializeRow(deleted as Record<string, unknown>);
}
