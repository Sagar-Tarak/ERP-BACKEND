import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./terms-and-conditions.controller";
import {
  createTermsSchema,
  updateTermsSchema,
} from "./terms-and-conditions.schema";

export default createMasterRouter({
  auditTable: "terms_and_conditions",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createTermsSchema,
  updateSchema: updateTermsSchema,
  controller,
});
