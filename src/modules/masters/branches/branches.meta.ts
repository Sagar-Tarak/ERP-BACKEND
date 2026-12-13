import {
  text,
  lookup,
  flag,
  name,
  active,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const branchesMeta = defineMasterMeta({
  key: "branches",
  label: "Branches",
  domain: "warehouse",
  fields: [
    name,
    text("shortName", "Short name"),
    text("panNo", "PAN"),
    lookup("parentId", "Parent branch", "branches"),
    ...["gstin", "addressLine1", "addressLine2", "city"].map((key) =>
      text(key, key),
    ),
    lookup("stateId", "State", "states"),
    { ...text("country", "Country"), initialValue: "IN" },
    ...["postalCode", "phone", "email"].map((key) => text(key, key)),
    flag("isDefault", "Default"),
    active,
  ],
});
