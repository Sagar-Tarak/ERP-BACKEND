import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const brandsQueryConfig = defineQueryConfig({
  model: "brands",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
