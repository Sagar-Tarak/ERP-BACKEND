import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const accountGroupsQueryConfig = defineQueryConfig({
  model: "accountGroups",
  softDelete: true,
  defaultSort: { field: "code", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "parentId", type: "string", filterable: true },
    {
      field: "nature",
      type: "enum",
      filterable: true,
      sortable: true,
      enumValues: ["asset", "liability", "equity", "income", "expense"],
    },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
