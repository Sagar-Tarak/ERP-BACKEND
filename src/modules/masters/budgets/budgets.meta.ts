import { text, lookup, decimal, active } from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const budgetsMeta = defineMasterMeta({
  key: "budgets",
  label: "Budgets",
  domain: "accounts",
  fields: [
    {
      ...lookup("departmentId", "Department", "departments"),
      updateable: false,
    },
    {
      ...lookup("costCenterId", "Cost center", "cost-centers"),
      updateable: false,
    },
    { ...text("financialYear", "Financial year", true), updateable: false },
    decimal("allocatedAmount", "Allocated amount", true),
    active,
  ],
  noDelete: true,
});
