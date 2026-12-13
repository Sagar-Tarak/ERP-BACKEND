import { text, name, active, code } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const statesMeta = defineMasterMeta({
  key: "states",
  label: "States",
  domain: "finance",
  fields: [
    code,
    name,
    text("gstStateCode", "GST state code"),
    { ...text("country", "Country"), initialValue: "IN" },
    active,
  ],
});
