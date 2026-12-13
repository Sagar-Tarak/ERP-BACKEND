import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./sac-codes.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listSacCodes,
    lookup: service.lookupSacCodes,
    get: service.getSacCodeById,
    create: (companyId, data) => service.createSacCode(companyId, data),
    update: service.updateSacCode,
    remove: service.deleteSacCode,
  });
