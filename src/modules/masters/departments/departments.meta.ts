import { text, name, active, lookup } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const departmentsMeta = defineMasterMeta({
  key: "departments",
  label: "Departments",
  domain: "inventory",
  fields: [
    name,
    text("shortName", "Short name"),
    lookup("parentId", "Parent department", "departments"),
    text("headUserId", "Head user ID"),
    active,
  ],
});
