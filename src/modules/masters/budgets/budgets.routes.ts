import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./budgets.controller";
import { createBudgetSchema, updateBudgetSchema } from "./budgets.schema";

export default createMasterRouter({
  auditTable: "budgets",
  permissions: {
    write: "masters:accounts:write",
  },
  createSchema: createBudgetSchema,
  updateSchema: updateBudgetSchema,
  controller,
});
