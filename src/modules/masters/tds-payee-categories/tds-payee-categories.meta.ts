import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import { code, name, active } from "../../../core/meta/meta-fields";
export const tdsPayeeCategoriesMeta = defineMasterMeta({
  key: "tds-payee-categories",
  label: "TDS payee categories",
  domain: "finance",
  fields: [code, name, active],
});
