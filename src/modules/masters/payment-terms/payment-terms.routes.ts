import { createMasterRouter } from "../../../shared/http/master-router";
import * as controller from "./payment-terms.controller";
import {
  createPaymentTermSchema,
  updatePaymentTermSchema,
} from "./payment-terms.schema";

export default createMasterRouter({
  auditTable: "payment_terms",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createPaymentTermSchema,
  updateSchema: updatePaymentTermSchema,
  controller,
});
