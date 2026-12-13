import { text, flag, name, active } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const warehousesMeta = defineMasterMeta({
  key: "warehouses",
  label: "Warehouses",
  domain: "warehouse",
  fields: [
    name,
    ...[
      "addressLine1",
      "addressLine2",
      "city",
      "state",
      "country",
      "postalCode",
      "contactPerson",
      "contactPhone",
    ].map((key) => text(key, key)),
    flag("isDefault", "Default"),
    active,
  ],
});
