import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const bankAccountsQueryConfig = defineQueryConfig({
  model: "bankAccounts",
  softDelete: true,
  defaultSort: { field: "accountName", direction: "asc" },
  columns: [
    { field: "accountName", type: "string", searchable: true, sortable: true },
    { field: "bankName", type: "string", searchable: true, sortable: true },
    { field: "accountNumber", type: "string", searchable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
