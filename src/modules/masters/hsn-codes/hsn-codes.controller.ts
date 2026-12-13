import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./hsn-codes.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listHsnCodes,
    lookup: service.lookupHsnCodes,
    get: service.getHsnCodeById,
    create: (companyId, data) => service.createHsnCode(companyId, data),
    update: service.updateHsnCode,
    remove: service.deleteHsnCode,
  });
