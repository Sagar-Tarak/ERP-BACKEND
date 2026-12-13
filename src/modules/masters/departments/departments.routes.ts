import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./departments.controller";
import {
  createDepartmentSchema,
  updateDepartmentSchema,
} from "./departments.schema";

export default createMasterRouter({
  auditTable: "departments",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: createDepartmentSchema,
  updateSchema: updateDepartmentSchema,
  controller,
});
