import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createExchangeRateSchema,
  updateExchangeRateSchema,
} from "./exchange-rates.schema";
import * as controller from "./exchange-rates.controller";

export default createMasterRouter({
  auditTable: "exchange_rates",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createExchangeRateSchema,
  updateSchema: updateExchangeRateSchema,
  controller,
});
