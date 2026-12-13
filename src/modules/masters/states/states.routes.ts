import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./states.controller";
import { createStateSchema, updateStateSchema } from "./states.schema";

export default createMasterRouter({
  auditTable: "states",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createStateSchema,
  updateSchema: updateStateSchema,
  controller,
});
