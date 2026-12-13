import { lookup, name, active } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const costCentersMeta = defineMasterMeta({
  key: "cost-centers",
  label: "Cost centers",
  domain: "finance",
  fields: [name, lookup("departmentId", "Department", "departments"), active],
});
