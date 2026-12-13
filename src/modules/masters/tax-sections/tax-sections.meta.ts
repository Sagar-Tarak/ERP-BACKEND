import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import {
  code,
  name,
  description,
  active,
} from "../../../core/meta/meta-fields";
export const taxSectionsMeta = defineMasterMeta({
  key: "tax-sections",
  label: "Tax sections",
  domain: "finance",
  fields: [code, name, description, active],
});
