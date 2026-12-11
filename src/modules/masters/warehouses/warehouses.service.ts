import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { warehouses } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
} from "./warehouses.schema";

export async function listWarehouses(
  companyId: string,
  opts: { search?: string; activeOnly?: boolean; limit: number; offset: number }
) {
  const conditions = [
    eq(warehouses.companyId, companyId),
    isNull(warehouses.deletedAt),
  ];
  if (opts.activeOnly) {
    conditions.push(eq(warehouses.isActive, true));
  }
  const searchFilter = buildSearchFilter(
    opts.search,
    warehouses.name,
    warehouses.code,
    warehouses.city
  );
  if (searchFilter) conditions.push(searchFilter);

  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(warehouses)
      .where(where)
      .orderBy(asc(warehouses.name))
      .limit(opts.limit)
      .offset(opts.offset),
    db.select({ total: count() }).from(warehouses).where(where),
  ]);

  return { rows, total };
}

export async function getWarehouseById(companyId: string, id: string) {
  const [row] = await db
    .select()
    .from(warehouses)
    .where(
      and(
        eq(warehouses.id, id),
        eq(warehouses.companyId, companyId),
        isNull(warehouses.deletedAt)
      )
    )
    .limit(1);

  if (!row) throw AppError.notFound("Warehouse not found");
  return row;
}

export async function createWarehouse(
  companyId: string,
  data: CreateWarehouseInput
) {
  return db.transaction(async (tx) => {
    const code = await codeGenerationService.next(
      companyId,
      "WAREHOUSE",
      { executor: tx }
    );

    if (data.isDefault) {
      await tx
        .update(warehouses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(eq(warehouses.companyId, companyId), isNull(warehouses.deletedAt))
        );
    }

    const [created] = await tx
      .insert(warehouses)
      .values({
        id: crypto.randomUUID(),
        companyId,
        code,
        name: data.name,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        state: data.state,
        country: data.country,
        postalCode: data.postalCode,
        contactPerson: data.contactPerson,
        contactPhone: data.contactPhone,
        isDefault: data.isDefault,
        isActive: data.isActive,
      })
      .returning();

    return created;
  });
}

export async function updateWarehouse(
  companyId: string,
  id: string,
  data: UpdateWarehouseInput
) {
  return db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(warehouses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(eq(warehouses.companyId, companyId), isNull(warehouses.deletedAt))
        );
    }

    const [updated] = await tx
      .update(warehouses)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(warehouses.id, id),
          eq(warehouses.companyId, companyId),
          isNull(warehouses.deletedAt)
        )
      )
      .returning();

    if (!updated) throw AppError.notFound("Warehouse not found");
    return updated;
  });
}

export async function deleteWarehouse(companyId: string, id: string) {
  const [deleted] = await db
    .update(warehouses)
    .set({
      deletedAt: new Date(),
      isActive: false,
      isDefault: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(warehouses.id, id),
        eq(warehouses.companyId, companyId),
        isNull(warehouses.deletedAt)
      )
    )
    .returning();

  if (!deleted) throw AppError.notFound("Warehouse not found");
  return deleted;
}
