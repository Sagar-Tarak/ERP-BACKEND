import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./categories.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listCategories,
    lookup: service.lookupCategories,
    get: service.getCategoryById,
    create: service.createCategory,
    update: service.updateCategory,
    remove: service.deleteCategory,
  });
