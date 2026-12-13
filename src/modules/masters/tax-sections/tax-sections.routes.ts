import { createMasterRouter } from "../../../shared/http/master-router";
import {
  createTaxSectionSchema,
  updateTaxSectionSchema,
} from "./tax-sections.schema";
import * as controller from "./tax-sections.controller";

export default createMasterRouter({
  auditTable: "tax_sections",
  permissions: {
    write: "masters:finance:write",
    delete: "masters:finance:delete",
  },
  createSchema: createTaxSectionSchema,
  updateSchema: updateTaxSectionSchema,
  controller,
});
