import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const currenciesQueryConfig = defineQueryConfig({
  model: "currencies",
  softDelete: true,
  defaultSort: { field: "code", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
