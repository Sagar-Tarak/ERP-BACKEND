import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createTdsPayeeRateSchema,
  updateTdsPayeeRateSchema,
} from "./tds-payee-rates.schema";
import * as controller from "./tds-payee-rates.controller";

export default createMasterRouter({
  auditTable: "tds_payee_rates",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createTdsPayeeRateSchema,
  updateSchema: updateTdsPayeeRateSchema,
  controller,
});
