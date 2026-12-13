import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./bank-accounts.controller";
import {
  createBankAccountSchema,
  updateBankAccountSchema,
} from "./bank-accounts.schema";

export default createMasterRouter({
  auditTable: "bank_accounts",
  permissions: {
    write: "masters:accounts:write",
    delete: "masters:accounts:delete",
  },
  createSchema: createBankAccountSchema,
  updateSchema: updateBankAccountSchema,
  controller,
});
