import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import {
  code,
  name,
  active,
  lookup,
  select,
} from "../../../core/meta/meta-fields";
export const storageLocationsMeta = defineMasterMeta({
  key: "storage-locations",
  label: "Storage locations",
  domain: "warehouse",
  fields: [
    code,
    name,
    lookup("warehouseId", "Warehouse", "warehouses", true),
    {
      ...select("locationType", "Location type", [
        "storage",
        "receiving",
        "quarantine",
        "dispatch",
      ]),
      required: true,
    },
    active,
  ],
});
