import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createTdsPayeeCategorySchema,
  updateTdsPayeeCategorySchema,
} from "./tds-payee-categories.schema";
import * as controller from "./tds-payee-categories.controller";
export default createMasterRouter({
  auditTable: "tds_payee_categories",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createTdsPayeeCategorySchema,
  updateSchema: updateTdsPayeeCategorySchema,
  controller,
});
