import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import {
  code,
  name,
  description,
  active,
} from "../../../core/meta/meta-fields";
export const brandsMeta = defineMasterMeta({
  key: "brands",
  label: "Brands",
  domain: "inventory",
  fields: [code, name, description, active],
});
