import {
  text,
  decimal,
  active,
  code,
  description,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const sacCodesMeta = defineMasterMeta({
  key: "sac-codes",
  label: "SAC codes",
  domain: "finance",
  fields: [
    code,
    text("description", "Description", true),
    decimal("gstRate", "GST rate", true),
    active,
  ],
});
