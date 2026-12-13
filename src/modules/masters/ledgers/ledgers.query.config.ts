import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const ledgersQueryConfig = defineQueryConfig({
  model: "ledgerAccounts",
  softDelete: true,
  defaultSort: { field: "code", direction: "asc" },
  columns: [
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "groupId", type: "string", filterable: true },
    {
      field: "nature",
      type: "enum",
      filterable: true,
      sortable: true,
      enumValues: ["asset", "liability", "equity", "income", "expense"],
    },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
    { field: "createdAt", type: "date", sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
