import { defineQueryConfig } from "../../../shared/db/query-engine";

export const suppliersQueryConfig = defineQueryConfig({
  model: "suppliers",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "email", type: "string", searchable: true },
    { field: "taxNumber", type: "string", searchable: true },
    { field: "panNumber", type: "string", searchable: true },
    { field: "stateId", type: "string", filterable: true },
    { field: "isMsme", type: "boolean", filterable: true },
    {
      field: "status",
      type: "enum",
      filterable: true,
      sortable: true,
      enumValues: ["active", "inactive", "blacklisted"],
    },
    { field: "createdAt", type: "date", sortable: true },
  ],
});
