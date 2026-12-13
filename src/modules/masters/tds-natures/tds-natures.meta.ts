import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import {
  code,
  name,
  active,
  lookup,
  decimal,
} from "../../../core/meta/meta-fields";
export const tdsNaturesMeta = defineMasterMeta({
  key: "tds-natures",
  label: "TDS natures",
  domain: "finance",
  fields: [
    code,
    name,
    lookup("taxSectionId", "Tax section", "tax-sections", true),
    { ...decimal("thresholdAmount", "Threshold amount"), initialValue: "0" },
    active,
  ],
});
