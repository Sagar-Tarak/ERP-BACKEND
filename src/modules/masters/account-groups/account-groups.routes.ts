import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./account-groups.controller";
import {
  createAccountGroupSchema,
  updateAccountGroupSchema,
} from "./account-groups.schema";

export default createMasterRouter({
  auditTable: "account_groups",
  permissions: {
    write: "masters:accounts:write",
    delete: "masters:accounts:delete",
  },
  createSchema: createAccountGroupSchema,
  updateSchema: updateAccountGroupSchema,
  controller,
});
