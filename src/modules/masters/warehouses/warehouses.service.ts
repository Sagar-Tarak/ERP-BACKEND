import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  clearDefaultFlag,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { warehousesQueryConfig } from "./warehouses.query.config";
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
} from "./warehouses.schema";

export async function listWarehouses(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(warehousesQueryConfig, companyId, query);
}

export async function lookupWarehouses(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("warehouses", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  });
}

export async function getWarehouseById(companyId: string, id: string) {
  const row = await prisma.warehouses.findFirst({
    where: { id, companyId, deletedAt: null },
  });
  if (!row) throw AppError.notFound("Warehouse not found");
  return row;
}

export async function createWarehouse(
  companyId: string,
  data: CreateWarehouseInput,
) {
  return runInTransaction(async (tx) => {
    const code = await generateNextCode(companyId, "WAREHOUSE", {
      executor: tx,
    });
    if (data.isDefault) await clearDefaultFlag("warehouses", companyId, tx);

    return tx.warehouses.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        code,
        ...data,
      },
    });
  });
}

export async function updateWarehouse(
  companyId: string,
  id: string,
  data: UpdateWarehouseInput,
) {
  return runInTransaction(async (tx) => {
    await findTenantRecordOrThrow("warehouses", id, companyId, "Warehouse", tx);
    if (data.isDefault) await clearDefaultFlag("warehouses", companyId, tx);

    return tx.warehouses.update({
      where: { id },
      data: { ...data, updatedAt: new Date() },
    });
  });
}

export async function deleteWarehouse(companyId: string, id: string) {
  return softDeleteTenantRecord("warehouses", id, companyId, "Warehouse", {
    extraData: { isDefault: false, updatedAt: new Date() },
  });
}
