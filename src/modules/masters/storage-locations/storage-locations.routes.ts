import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createStorageLocationSchema,
  updateStorageLocationSchema,
} from "./storage-locations.schema";
import * as controller from "./storage-locations.controller";

export default createMasterRouter({
  auditTable: "storage_locations",
  permissions: {
    write: "masters:warehouse:write",
    delete: "masters:warehouse:delete",
  },
  createSchema: createStorageLocationSchema,
  updateSchema: updateStorageLocationSchema,
  controller,
});
