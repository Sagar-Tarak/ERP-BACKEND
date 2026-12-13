import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./branches.controller";
import { createBranchSchema, updateBranchSchema } from "./branches.schema";

export default createMasterRouter({
  auditTable: "branches",
  permissions: {
    write: "masters:warehouse:write",
    delete: "masters:warehouse:delete",
  },
  createSchema: createBranchSchema,
  updateSchema: updateBranchSchema,
  controller,
});
