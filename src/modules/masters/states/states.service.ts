import { prisma } from "../../../db/prisma";
import { listTenantLookup } from "../../../shared/db/lookup";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import {
  assertUniqueInCompany,
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
} from "../../../shared/db/tenant-guard";
import type { DbExecutor } from "../../../shared/engines/code-generator";
import { statesQueryConfig } from "./states.query.config";
import type { CreateStateInput, UpdateStateInput } from "./states.schema";

export async function listStates(
  companyId: string,
  query: Record<string, unknown>,
) {
  return executeQuery(statesQueryConfig, companyId, query);
}

export async function lookupStates(
  companyId: string,
  query: Record<string, unknown>,
) {
  return listTenantLookup("states", companyId, query, {
    select: { id: true, name: true, code: true, gstStateCode: true },
    searchFields: ["name", "code", "gstStateCode"],
  });
}

export async function getStateById(companyId: string, id: string) {
  const record = await findTenantRecordOrThrow(
    "states",
    id,
    companyId,
    "State",
  );
  return serializeRow(record);
}

export async function createState(
  companyId: string,
  data: CreateStateInput,
  executor: DbExecutor = prisma,
) {
  await assertUniqueInCompany(
    "states",
    companyId,
    "code",
    data.code,
    undefined,
    "State code",
    executor,
  );
  await assertUniqueInCompany(
    "states",
    companyId,
    "name",
    { equals: data.name, mode: "insensitive" },
    undefined,
    "State name",
    executor,
  );

  return executor.states.create({
    data: { id: crypto.randomUUID(), companyId, ...data },
  });
}

export async function updateState(
  companyId: string,
  id: string,
  data: UpdateStateInput,
  executor: DbExecutor = prisma,
) {
  await findTenantRecordOrThrow("states", id, companyId, "State", executor);
  if (data.code !== undefined) {
    await assertUniqueInCompany(
      "states",
      companyId,
      "code",
      data.code,
      id,
      "State code",
      executor,
    );
  }
  if (data.name !== undefined) {
    await assertUniqueInCompany(
      "states",
      companyId,
      "name",
      { equals: data.name, mode: "insensitive" },
      id,
      "State name",
      executor,
    );
  }

  return executor.states.update({
    where: { id },
    data: { ...data, updatedAt: new Date() },
  });
}

export async function deleteState(companyId: string, id: string) {
  return softDeleteTenantRecord("states", id, companyId, "State", {
    extraData: { updatedAt: new Date() },
  });
}
