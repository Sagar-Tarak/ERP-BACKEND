import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { paymentTerms } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { AppError } from "../../../shared/http/errors";
import type {
  CreatePaymentTermInput,
  UpdatePaymentTermInput,
} from "./payment-terms.schema";

export async function listPaymentTerms(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean }
) {
  const conditions = [
    eq(paymentTerms.companyId, companyId),
    isNull(paymentTerms.deletedAt),
  ];
  if (opts.activeOnly) {
    conditions.push(eq(paymentTerms.isActive, true));
  }
  const searchFilter = buildSearchFilter(
    opts.search,
    paymentTerms.name,
    paymentTerms.code
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(paymentTerms)
    .where(and(...conditions))
    .orderBy(asc(paymentTerms.days), asc(paymentTerms.name));
}

export async function createPaymentTerm(
  companyId: string,
  data: CreatePaymentTermInput
) {
  return db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(paymentTerms)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(paymentTerms.companyId, companyId),
            isNull(paymentTerms.deletedAt)
          )
        );
    }

    const [created] = await tx
      .insert(paymentTerms)
      .values({
        id: crypto.randomUUID(),
        companyId,
        code: data.code,
        name: data.name,
        days: data.days,
        description: data.description,
        isDefault: data.isDefault,
        isActive: data.isActive,
      })
      .returning();

    return created;
  });
}

export async function updatePaymentTerm(
  companyId: string,
  id: string,
  data: UpdatePaymentTermInput
) {
  return db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(paymentTerms)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(paymentTerms.companyId, companyId),
            isNull(paymentTerms.deletedAt)
          )
        );
    }

    const [updated] = await tx
      .update(paymentTerms)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(paymentTerms.id, id),
          eq(paymentTerms.companyId, companyId),
          isNull(paymentTerms.deletedAt)
        )
      )
      .returning();

    if (!updated) throw AppError.notFound("Payment term not found");
    return updated;
  });
}

export async function deletePaymentTerm(companyId: string, id: string) {
  const [deleted] = await db
    .update(paymentTerms)
    .set({
      deletedAt: new Date(),
      isActive: false,
      isDefault: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(paymentTerms.id, id),
        eq(paymentTerms.companyId, companyId),
        isNull(paymentTerms.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Payment term not found");
  return deleted;
}
