import {
  flag,
  name,
  active,
  code,
  description,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const paymentTermsMeta = defineMasterMeta({
  key: "payment-terms",
  label: "Payment terms",
  domain: "finance",
  fields: [
    name,
    code,
    { name: "days", label: "Days", widget: "number", initialValue: 0 },
    description,
    flag("isDefault", "Default"),
    active,
  ],
});
