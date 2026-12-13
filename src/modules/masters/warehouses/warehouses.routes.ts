import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./warehouses.controller";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "./warehouses.schema";

export default createMasterRouter({
  auditTable: "warehouses",
  permissions: {
    write: "masters:warehouse:write",
    delete: "masters:warehouse:delete",
  },
  createSchema: createWarehouseSchema,
  updateSchema: updateWarehouseSchema,
  controller,
});
