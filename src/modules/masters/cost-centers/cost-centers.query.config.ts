import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const costCentersQueryConfig = defineQueryConfig({
  model: "costCenters",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "departmentId", type: "string", filterable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
