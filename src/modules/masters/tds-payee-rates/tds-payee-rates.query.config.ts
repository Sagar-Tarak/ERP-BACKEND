import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const tdsPayeeRatesQueryConfig = defineQueryConfig({
  model: "tdsPayeeRates",
  softDelete: true,
  defaultSort: { field: "effectiveFrom", direction: "desc" },
  columns: [
    { field: "tdsNatureId", type: "string", filterable: true },
    { field: "tdsPayeeCategoryId", type: "string", filterable: true },
    { field: "effectiveFrom", type: "date", sortable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
