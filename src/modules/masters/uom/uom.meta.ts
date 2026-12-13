import { text, select, name, active } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const uomMeta = defineMasterMeta({
  key: "uom",
  label: "Units of measure",
  domain: "inventory",
  fields: [
    name,
    text("abbreviation", "Abbreviation", true),
    select("type", "Type", [
      "quantity",
      "weight",
      "volume",
      "length",
      "time",
      "other",
    ]),
    active,
  ],
});
