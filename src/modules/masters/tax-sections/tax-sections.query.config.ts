import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const taxSectionsQueryConfig = defineQueryConfig({
  model: "taxSections",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
