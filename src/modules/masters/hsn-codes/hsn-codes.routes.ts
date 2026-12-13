import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./hsn-codes.controller";
import { createHsnCodeSchema, updateHsnCodeSchema } from "./hsn-codes.schema";

export default createMasterRouter({
  auditTable: "hsn_codes",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createHsnCodeSchema,
  updateSchema: updateHsnCodeSchema,
  controller,
});
