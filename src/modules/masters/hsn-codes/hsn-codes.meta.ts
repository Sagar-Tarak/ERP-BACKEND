import {
  text,
  decimal,
  active,
  code,
  description,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const hsnCodesMeta = defineMasterMeta({
  key: "hsn-codes",
  label: "HSN codes",
  domain: "finance",
  fields: [
    code,
    text("description", "Description", true),
    decimal("gstRate", "GST rate", true),
    active,
  ],
});
