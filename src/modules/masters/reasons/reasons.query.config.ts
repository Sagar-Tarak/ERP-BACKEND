import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const reasonsQueryConfig = defineQueryConfig({
  model: "reasons",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    {
      field: "category",
      type: "enum",
      enumValues: ["cancellation", "rejection", "return", "general"] as const,
      filterable: true,
      sortable: true,
    },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
