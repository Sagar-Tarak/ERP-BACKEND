import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertBelongsToCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { costCentersQueryConfig } from "./cost-centers.query.config";
import type {
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from "./cost-centers.schema";

export async function listCostCenters(
  companyId: string,
  query: Record<string, unknown>,
) {
  const { rows } = await executeQuery(costCentersQueryConfig, companyId, query);
  return rows;
}

export async function lookupCostCenters(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("costCenters", companyId, query, {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  });
}

export async function getCostCenterById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "costCenters",
    id,
    companyId,
    "Cost center",
  );
  return serializeRow(record);
}

export async function createCostCenter(
  companyId: string,
  data: CreateCostCenterInput,
) {
  await assertBelongsToCompany(
    "departments",
    data.departmentId,
    companyId,
    "Department",
  );
  const code = await generateNextCode(companyId, "COST_CENTER");

  return prisma.costCenters.create({
    data: { id: crypto.randomUUID(), companyId, code, ...data },
  });
}

export async function updateCostCenter(
  companyId: string,
  id: string,
  data: UpdateCostCenterInput,
) {
  await assertBelongsToCompany(
    "departments",
    data.departmentId,
    companyId,
    "Department",
  );
  await findTenantRecordOrThrow("costCenters", id, companyId, "Cost center");

  return prisma.costCenters.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteCostCenter(companyId: string, id: string) {
  return softDeleteTenantRecord("costCenters", id, companyId, "Cost center", {
    extraData: { updatedAt: new Date() },
  });
}
