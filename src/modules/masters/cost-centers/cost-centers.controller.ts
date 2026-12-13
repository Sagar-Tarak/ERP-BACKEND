import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./cost-centers.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listCostCenters,
    lookup: service.lookupCostCenters,
    get: service.getCostCenterById,
    create: service.createCostCenter,
    update: service.updateCostCenter,
    remove: service.deleteCostCenter,
  });
