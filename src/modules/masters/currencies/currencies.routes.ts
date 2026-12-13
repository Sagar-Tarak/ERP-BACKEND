import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createCurrencySchema,
  updateCurrencySchema,
} from "./currencies.schema";
import * as controller from "./currencies.controller";
export default createMasterRouter({
  auditTable: "currencies",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createCurrencySchema,
  updateSchema: updateCurrencySchema,
  controller,
});
