import { defineQueryConfig } from "../../../shared/db/query-engine";
export const budgetsQueryConfig = defineQueryConfig({
  model: "budgets",
  defaultSort: { field: "financialYear", direction: "desc" },
  columns: [
    {
      field: "financialYear",
      type: "string",
      sortable: true,
      filterable: true,
    },
    { field: "departmentId", type: "string", filterable: true },
    { field: "costCenterId", type: "string", filterable: true },
  ],
});
