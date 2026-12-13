import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./states.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listStates,
    lookup: service.lookupStates,
    get: service.getStateById,
    create: (companyId, data) => service.createState(companyId, data),
    update: service.updateState,
    remove: service.deleteState,
  });
