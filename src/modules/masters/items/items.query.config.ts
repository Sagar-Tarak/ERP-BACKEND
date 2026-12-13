import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const itemsQueryConfig = defineQueryConfig({
  model: "items",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "hsnCode", type: "string", searchable: true },
    { field: "barcode", type: "string", searchable: true },
    { field: "categoryId", type: "string", filterable: true },
    {
      field: "type",
      type: "enum",
      filterable: true,
      sortable: true,
      enumValues: ["product", "service", "asset"],
    },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
    { field: "standardPrice", type: "number", sortable: true },
    { field: "createdAt", type: "date", sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
