import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./reasons.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listReasons,
    lookup: service.lookupReasons,
    get: service.getReasonById,
    create: service.createReason,
    update: service.updateReason,
    remove: service.deleteReason,
  });
