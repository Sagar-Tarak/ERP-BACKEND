import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./reasons.controller";
import { createReasonSchema, updateReasonSchema } from "./reasons.schema";

export default createMasterRouter({
  auditTable: "reasons",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: createReasonSchema,
  updateSchema: updateReasonSchema,
  controller,
});
