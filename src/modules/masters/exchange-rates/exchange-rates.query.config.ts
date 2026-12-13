import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const exchangeRatesQueryConfig = defineQueryConfig({
  model: "exchangeRates",
  softDelete: true,
  defaultSort: { field: "effectiveDate", direction: "desc" },
  columns: [
    { field: "fromCurrencyId", type: "string", filterable: true },
    { field: "toCurrencyId", type: "string", filterable: true },
    { field: "effectiveDate", type: "date", sortable: true },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
