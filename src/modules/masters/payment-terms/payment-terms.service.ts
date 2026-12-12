import { findTenantRecordOrThrow } from "../../../shared/db/tenant-guard";
import { prisma } from "../../../db/prisma";
import type { Prisma, paymentTerms } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { AppError } from "../../../shared/http/errors";
import type {
  CreatePaymentTermInput,
  UpdatePaymentTermInput,
} from "./payment-terms.schema";

export async function listPaymentTerms(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    pagination?: { skip?: number; take?: number };
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code");
  const where: Prisma.paymentTermsWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const rows = await prisma.paymentTerms.findMany({
    ...(opts.pagination ?? {}),
    where,
    orderBy: [{ days: "asc" }, { name: "asc" }],
  });
  return rows;
}

export async function createPaymentTerm(
  companyId: string,
  data: CreatePaymentTermInput,
) {
  const created = await prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.paymentTerms.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.paymentTerms.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
        code: data.code,
        name: data.name,
        days: data.days,
        description: data.description,
        isDefault: data.isDefault,
        isActive: data.isActive,
      },
    });
  });

  return created;
}

export async function updatePaymentTerm(
  companyId: string,
  id: string,
  data: UpdatePaymentTermInput,
) {
  if (data.code !== undefined) {
    const duplicate = await prisma.paymentTerms.findFirst({
      where: {
        companyId: companyId,
        deletedAt: null,
        code: data.code,
        id: { not: id },
      },
      select: { id: true },
    });
    if (duplicate) throw AppError.conflict("Payment term code already exists");
  }

  const updated = await prisma.$transaction(async (tx) => {
    await findTenantRecordOrThrow(
      "paymentTerms",
      id,
      companyId,
      "Payment term",
      tx,
    );

    if (data.isDefault) {
      await tx.paymentTerms.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.paymentTerms.update({
      where: { id },
      data: {
        ...(data.code !== undefined ? { code: data.code } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.days !== undefined ? { days: data.days } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        updatedAt: new Date(),
      },
    });
  });

  return updated;
}

export async function deletePaymentTerm(companyId: string, id: string) {
  await findTenantRecordOrThrow("paymentTerms", id, companyId, "Payment term");

  const deleted = await prisma.paymentTerms.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false,
      isDefault: false,
      updatedAt: new Date(),
    },
  });

  return deleted;
}
