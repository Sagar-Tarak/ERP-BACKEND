import { defineQueryConfig } from "../../../shared/db/query-engine";
export const suppliersQueryConfig = defineQueryConfig({
  model: "suppliers",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "status", type: "string", filterable: true },
  ],
});
