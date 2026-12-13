import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./sac-codes.controller";
import { createSacCodeSchema, updateSacCodeSchema } from "./sac-codes.schema";

export default createMasterRouter({
  auditTable: "sac_codes",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createSacCodeSchema,
  updateSchema: updateSacCodeSchema,
  controller,
});
