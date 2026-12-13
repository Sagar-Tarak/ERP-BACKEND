import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const sacCodesQueryConfig = defineQueryConfig({
  model: "sacCodes",
  softDelete: true,
  defaultSort: { field: "code", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "description", type: "string", searchable: true, sortable: false },
    { field: "gstRate", type: "number", filterable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
