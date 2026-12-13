import {
  lookup,
  select,
  decimal,
  name,
  active,
  code,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const taxesMeta = defineMasterMeta({
  key: "taxes",
  label: "Tax rates",
  domain: "finance",
  fields: [
    name,
    code,
    decimal("rate", "Rate", true),
    select("type", "Type", ["percentage", "fixed"]),
    lookup("inputTaxAccountId", "Input tax account", "ledgers"),
    active,
  ],
  endpoint: "/masters/taxes/rates",
});
