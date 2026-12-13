import { defineMasterMeta } from "../../../core/meta/define-resource-meta";
import { active, lookup, decimal } from "../../../core/meta/meta-fields";
const base = defineMasterMeta({
  key: "tds-payee-rates",
  label: "TDS payee rates",
  domain: "finance",
  fields: [
    lookup("tdsNatureId", "TDS nature", "tds-natures", true),
    lookup(
      "tdsPayeeCategoryId",
      "Payee category",
      "tds-payee-categories",
      true,
    ),
    decimal("rate", "Rate (%)", true),
    decimal("panMissingRate", "PAN missing rate (%)", true),
    {
      name: "effectiveFrom",
      label: "Effective from",
      widget: "date",
      required: true,
    },
    { name: "effectiveTo", label: "Effective to", widget: "date" },
    active,
  ],
});
export const tdsPayeeRatesMeta = {
  ...base,
  columns: [
    {
      key: "tdsNatureId",
      header: "TDS nature",
      type: "string",
      displayPath: "tdsNatures.name",
    },
    {
      key: "tdsPayeeCategoryId",
      header: "Payee category",
      type: "string",
      displayPath: "tdsPayeeCategories.name",
    },
    { key: "rate", header: "Rate (%)", type: "decimal" },
    { key: "effectiveFrom", header: "Effective from", type: "date" },
    { key: "effectiveTo", header: "Effective to", type: "date" },
    { key: "isActive", header: "Status", type: "boolean" },
  ],
};
