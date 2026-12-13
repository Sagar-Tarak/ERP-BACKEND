import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./ledgers.controller";
import { createLedgerSchema, updateLedgerSchema } from "./ledgers.schema";

export default createMasterRouter({
  auditTable: "ledger_accounts",
  permissions: {
    write: "masters:accounts:write",
    delete: "masters:accounts:delete",
  },
  createSchema: createLedgerSchema,
  updateSchema: updateLedgerSchema,
  controller,
});
