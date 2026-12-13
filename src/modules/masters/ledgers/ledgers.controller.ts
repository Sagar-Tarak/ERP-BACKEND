import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./ledgers.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listLedgers,
    lookup: service.lookupLedgers,
    get: service.getLedgerById,
    create: (companyId, data, userId) =>
      service.createLedger(companyId, userId, data),
    update: service.updateLedger,
    remove: service.deleteLedger,
  });
