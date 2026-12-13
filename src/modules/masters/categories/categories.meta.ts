import {
  text,
  lookup,
  name,
  active,
  code,
  description,
  decimal,
  select,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const categoriesMeta = defineMasterMeta({
  key: "categories",
  label: "Item categories",
  domain: "inventory",
  fields: [
    name,
    text("code", "Code"),
    lookup("parentId", "Parent category", "categories"),
    description,
    {
      ...select("itemType", "Item type", ["product", "service", "asset"]),
      initialValue: undefined,
    },
    decimal("minEstimatedPrice", "Minimum estimated price"),
    decimal("maxEstimatedPrice", "Maximum estimated price"),
    active,
  ],
});
