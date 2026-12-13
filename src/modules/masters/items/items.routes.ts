import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./items.controller";
import { createItemSchema, updateItemSchema } from "./items.schema";

export default createMasterRouter({
  auditTable: "items",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: createItemSchema,
  updateSchema: updateItemSchema,
  controller,
});
