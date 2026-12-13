import { createMasterRouter } from "../../../shared/http/master-router";
import { createBrandSchema, updateBrandSchema } from "./brands.schema";
import * as controller from "./brands.controller";

export default createMasterRouter({
  auditTable: "brands",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: createBrandSchema,
  updateSchema: updateBrandSchema,
  controller,
});
