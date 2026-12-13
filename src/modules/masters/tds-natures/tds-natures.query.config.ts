import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const tdsNaturesQueryConfig = defineQueryConfig({
  model: "tdsNatures",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "taxSectionId", type: "string", filterable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
