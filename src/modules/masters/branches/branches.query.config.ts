import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const branchesQueryConfig = defineQueryConfig({
  model: "branches",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "city", type: "string", searchable: true, sortable: true },
    { field: "gstin", type: "string", searchable: true, sortable: false },
    { field: "isDefault", type: "boolean", filterable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
