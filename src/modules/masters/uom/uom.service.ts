import { and, asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { unitsOfMeasure, uomConversions } from "../../../db/schema/masters";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { assertAllBelongToCompany } from "../../../shared/db/tenant-guard";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateConversionInput,
  CreateUomInput,
  UpdateUomInput,
} from "./uom.schema";

export async function listUoms(
  companyId: string,
  filters: { search?: string; activeOnly?: boolean }
) {
  const conditions = [eq(unitsOfMeasure.companyId, companyId)];
  if (filters.activeOnly) {
    conditions.push(eq(unitsOfMeasure.isActive, true));
  }
  const searchFilter = buildSearchFilter(
    filters.search,
    unitsOfMeasure.name,
    unitsOfMeasure.abbreviation
  );
  if (searchFilter) conditions.push(searchFilter);

  return db
    .select()
    .from(unitsOfMeasure)
    .where(and(...conditions))
    .orderBy(asc(unitsOfMeasure.name));
}

export async function createUom(companyId: string, data: CreateUomInput) {
  const [existing] = await db
    .select({ id: unitsOfMeasure.id })
    .from(unitsOfMeasure)
    .where(
      and(
        eq(unitsOfMeasure.companyId, companyId),
        eq(unitsOfMeasure.abbreviation, data.abbreviation)
      )
    )
    .limit(1);

  if (existing) {
    throw AppError.conflict(`UOM '${data.abbreviation}' already exists`);
  }

  const [created] = await db
    .insert(unitsOfMeasure)
    .values({
      id: crypto.randomUUID(),
      companyId,
      name: data.name,
      abbreviation: data.abbreviation,
      type: data.type,
      isActive: data.isActive,
    })
    .returning();

  return created;
}

export async function updateUom(
  companyId: string,
  id: string,
  data: UpdateUomInput
) {
  const [updated] = await db
    .update(unitsOfMeasure)
    .set(data)
    .where(
      and(eq(unitsOfMeasure.id, id), eq(unitsOfMeasure.companyId, companyId))
    )
    .returning();

  if (!updated) throw AppError.notFound("UOM not found");
  return updated;
}

export async function deactivateUom(companyId: string, id: string) {
  const [updated] = await db
    .update(unitsOfMeasure)
    .set({ isActive: false })
    .where(
      and(eq(unitsOfMeasure.id, id), eq(unitsOfMeasure.companyId, companyId))
    )
    .returning();

  if (!updated) throw AppError.notFound("UOM not found");
  return updated;
}

export async function listUomConversions(companyId: string) {
  return db
    .select()
    .from(uomConversions)
    .where(eq(uomConversions.companyId, companyId));
}

export async function upsertUomConversion(
  companyId: string,
  data: CreateConversionInput
) {
  await assertAllBelongToCompany(
    unitsOfMeasure,
    [data.fromUomId, data.toUomId],
    companyId,
    "UOM"
  );

  const factor = String(data.conversionFactor);

  const [created] = await db
    .insert(uomConversions)
    .values({
      id: crypto.randomUUID(),
      companyId,
      fromUomId: data.fromUomId,
      toUomId: data.toUomId,
      conversionFactor: factor,
    })
    .onConflictDoUpdate({
      target: [
        uomConversions.companyId,
        uomConversions.fromUomId,
        uomConversions.toUomId,
      ],
      set: { conversionFactor: factor },
    })
    .returning();

  return created;
}

export async function deleteUomConversion(companyId: string, id: string) {
  const [deleted] = await db
    .delete(uomConversions)
    .where(
      and(eq(uomConversions.id, id), eq(uomConversions.companyId, companyId))
    )
    .returning();

  return deleted ?? null;
}
