import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./warehouses.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listWarehouses,
    lookup: service.lookupWarehouses,
    get: service.getWarehouseById,
    create: service.createWarehouse,
    update: service.updateWarehouse,
    remove: service.deleteWarehouse,
  });
