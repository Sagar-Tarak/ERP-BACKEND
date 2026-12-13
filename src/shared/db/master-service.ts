import type { Prisma } from "../../generated/prisma/client";
import { runInTransaction } from "../../db/after-commit";
import {
  listTenantLookup,
  type LookupModel,
  type LookupOptions,
} from "./lookup";
import { executeQuery, type QueryConfig } from "./query-engine";
import {
  findTenantRecordOrThrow,
  softDeleteTenantRecord,
  type TenantModel,
} from "./tenant-guard";

export function createMasterService<TCreate, TUpdate, TResult>(config: {
  model: TenantModel & LookupModel;
  label: string;
  query: QueryConfig;
  lookup: LookupOptions;
  transaction?: typeof runInTransaction;
  create: (
    tx: Prisma.TransactionClient,
    companyId: string,
    data: TCreate,
  ) => Promise<TResult>;
  update: (
    tx: Prisma.TransactionClient,
    companyId: string,
    id: string,
    data: TUpdate,
  ) => Promise<TResult>;
}) {
  const transaction = config.transaction ?? runInTransaction;
  return {
    list: (companyId: string, query: Record<string, unknown>) =>
      executeQuery(config.query, companyId, query),
    lookup: (companyId: string, query: Record<string, unknown>) =>
      listTenantLookup(config.model, companyId, query, config.lookup),
    get: (companyId: string, id: string) =>
      findTenantRecordOrThrow(config.model, id, companyId, config.label),
    create: (companyId: string, data: TCreate) =>
      transaction((tx) => config.create(tx, companyId, data)),
    update: (companyId: string, id: string, data: TUpdate) =>
      transaction(async (tx) => {
        await findTenantRecordOrThrow(
          config.model,
          id,
          companyId,
          config.label,
          tx,
        );
        return config.update(tx, companyId, id, data);
      }),
    remove: (companyId: string, id: string) =>
      transaction((tx) =>
        softDeleteTenantRecord(config.model, id, companyId, config.label, {
          executor: tx,
          extraData: { updatedAt: new Date() },
        }),
      ),
  };
}
