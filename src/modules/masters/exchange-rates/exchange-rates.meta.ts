import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import { active, lookup, decimal } from "../../../core/meta/meta-fields";
const base = defineMasterMeta({
  key: "exchange-rates",
  label: "Exchange rates",
  domain: "finance",
  fields: [
    lookup("fromCurrencyId", "From currency", "currencies", true),
    lookup("toCurrencyId", "To currency", "currencies", true),
    decimal("rate", "Rate", true),
    {
      name: "effectiveDate",
      label: "Effective date",
      widget: "date",
      required: true,
    },
    active,
  ],
});
export const exchangeRatesMeta = {
  ...base,
  columns: [
    {
      key: "fromCurrencyId",
      header: "From",
      type: "string",
      displayPath: "fromCurrency.code",
    },
    {
      key: "toCurrencyId",
      header: "To",
      type: "string",
      displayPath: "toCurrency.code",
    },
    { key: "rate", header: "Rate", type: "decimal" },
    { key: "effectiveDate", header: "Effective date", type: "date" },
    { key: "isActive", header: "Status", type: "boolean" },
  ],
};
