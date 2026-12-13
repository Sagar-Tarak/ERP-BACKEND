import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./cost-centers.controller";
import {
  createCostCenterSchema,
  updateCostCenterSchema,
} from "./cost-centers.schema";

export default createMasterRouter({
  auditTable: "cost_centers",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createCostCenterSchema,
  updateSchema: updateCostCenterSchema,
  controller,
});
