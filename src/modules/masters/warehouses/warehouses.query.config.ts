import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const warehousesQueryConfig = defineQueryConfig({
  model: "warehouses",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "city", type: "string", searchable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
    { field: "createdAt", type: "date", sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
