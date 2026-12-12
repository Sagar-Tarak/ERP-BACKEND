import { findTenantRecordOrThrow } from "../../../shared/db/tenant-guard";
import { prisma } from "../../../db/prisma";
import type { Prisma, warehouses } from "../../../generated/prisma/client";
import { buildSearchFilter } from "../../../shared/db/query-helpers";
import { codeGenerationService } from "../../../shared/services/code-generation.service";
import { AppError } from "../../../shared/http/errors";
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
} from "./warehouses.schema";

export async function listWarehouses(
  companyId: string,
  opts: {
    search?: string;
    activeOnly?: boolean;
    limit: number;
    sortOrder?: "asc" | "desc";
    offset: number;
  },
) {
  const orFilter = buildSearchFilter(opts.search, "name", "code", "city");
  const where: Prisma.warehousesWhereInput = {
    companyId: companyId,
    deletedAt: null,
    ...(opts.activeOnly ? { isActive: true } : {}),
    ...(orFilter ? { OR: orFilter } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.warehouses.findMany({
      where,
      orderBy: { name: opts.sortOrder ?? "asc" },
      take: opts.limit,
      skip: opts.offset,
    }),
    prisma.warehouses.count({ where }),
  ]);

  return { rows: rows, total };
}

export async function getWarehouseById(companyId: string, id: string) {
  const row = await prisma.warehouses.findFirst({
    where: { id, companyId: companyId, deletedAt: null },
  });

  if (!row) throw AppError.notFound("Warehouse not found");
  return row;
}

export async function createWarehouse(
  companyId: string,
  data: CreateWarehouseInput,
) {
  const created = await prisma.$transaction(async (tx) => {
    const code = await codeGenerationService.next(companyId, "WAREHOUSE", {
      executor: tx,
    });

    if (data.isDefault) {
      await tx.warehouses.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.warehouses.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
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
      },
    });
  });

  return created;
}

export async function updateWarehouse(
  companyId: string,
  id: string,
  data: UpdateWarehouseInput,
) {
  const updated = await prisma.$transaction(async (tx) => {
    await findTenantRecordOrThrow("warehouses", id, companyId, "Warehouse", tx);

    if (data.isDefault) {
      await tx.warehouses.updateMany({
        where: { companyId: companyId, deletedAt: null },
        data: { isDefault: false, updatedAt: new Date() },
      });
    }

    return tx.warehouses.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.addressLine1 !== undefined
          ? { addressLine1: data.addressLine1 }
          : {}),
        ...(data.addressLine2 !== undefined
          ? { addressLine2: data.addressLine2 }
          : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.state !== undefined ? { state: data.state } : {}),
        ...(data.country !== undefined ? { country: data.country } : {}),
        ...(data.postalCode !== undefined
          ? { postalCode: data.postalCode }
          : {}),
        ...(data.contactPerson !== undefined
          ? { contactPerson: data.contactPerson }
          : {}),
        ...(data.contactPhone !== undefined
          ? { contactPhone: data.contactPhone }
          : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        updatedAt: new Date(),
      },
    });
  });

  return updated;
}

export async function deleteWarehouse(companyId: string, id: string) {
  await findTenantRecordOrThrow("warehouses", id, companyId, "Warehouse");

  const deleted = await prisma.warehouses.update({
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
