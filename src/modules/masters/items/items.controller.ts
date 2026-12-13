import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./items.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listItems,
    lookup: service.lookupItems,
    get: service.getItemById,
    create: (companyId, data, userId) =>
      service.createItem(companyId, userId, data),
    update: service.updateItem,
    remove: service.deleteItem,
  });
