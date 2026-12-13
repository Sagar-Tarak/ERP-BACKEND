import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createTdsNatureSchema,
  updateTdsNatureSchema,
} from "./tds-natures.schema";
import * as controller from "./tds-natures.controller";

export default createMasterRouter({
  auditTable: "tds_natures",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createTdsNatureSchema,
  updateSchema: updateTdsNatureSchema,
  controller,
});
