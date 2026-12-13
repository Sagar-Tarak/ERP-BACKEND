import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import { text, name, active } from "../../../core/meta/meta-fields";
export const currenciesMeta = defineMasterMeta({
  key: "currencies",
  label: "Currencies",
  domain: "finance",
  fields: [
    text("code", "Currency code", true),
    name,
    text("symbol", "Symbol", true),
    {
      name: "decimalPlaces",
      label: "Decimal places",
      widget: "number",
      initialValue: 2,
    },
    active,
  ],
});
