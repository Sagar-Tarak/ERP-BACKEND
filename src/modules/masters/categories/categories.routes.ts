import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./categories.controller";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./categories.schema";

export default createMasterRouter({
  auditTable: "item_categories",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: createCategorySchema,
  updateSchema: updateCategorySchema,
  controller,
});
