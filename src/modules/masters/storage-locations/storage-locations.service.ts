import { runInTransaction } from "../../../db/after-commit";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { storageLocationsQueryConfig } from "./storage-locations.query.config";
import type {
  CreateStorageLocationInput,
  UpdateStorageLocationInput,
} from "./storage-locations.schema";
export const listStorageLocations = (
  companyId: string,
  query: Record<string, unknown>,
) => executeQuery(storageLocationsQueryConfig, companyId, query);
export const lookupStorageLocations = (
  companyId: string,
  query: Record<string, unknown>,
) =>
  listTenantLookup("storageLocations", companyId, query, {
    select: { id: true, name: true, code: true, warehouseId: true },
    searchFields: ["name", "code"],
  });
export const getStorageLocation = (companyId: string, id: string) =>
  findTenantRecordOrThrow(
    "storageLocations",
    id,
    companyId,
    "Storage location",
  );
export const createStorageLocation = (
  companyId: string,
  data: CreateStorageLocationInput,
) =>
  runInTransaction(async (tx) => {
    await assertBelongsToCompany(
      "warehouses",
      data.warehouseId,
      companyId,
      "Warehouse",
      tx,
    );
    return tx.storageLocations.create({
      data: { id: crypto.randomUUID(), companyId, ...data },
    });
  });
export const updateStorageLocation = (
  companyId: string,
  id: string,
  data: UpdateStorageLocationInput,
) =>
  runInTransaction(async (tx) => {
    await findTenantRecordOrThrow(
      "storageLocations",
      id,
      companyId,
      "Storage location",
      tx,
    );
    await assertBelongsToCompany(
      "warehouses",
      data.warehouseId,
      companyId,
      "Warehouse",
      tx,
    );
    return tx.storageLocations.update({
      where: { id, companyId, deletedAt: null },
      data: { ...data, updatedAt: new Date() },
    });
  });
export const deleteStorageLocation = (companyId: string, id: string) =>
  softDeleteTenantRecord(
    "storageLocations",
    id,
    companyId,
    "Storage location",
    { extraData: { updatedAt: new Date() } },
  );
