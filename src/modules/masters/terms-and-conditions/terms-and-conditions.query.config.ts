import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";

export const termsQueryConfig = defineQueryConfig({
  model: "termsAndConditions",
  softDelete: true,
  defaultSort: { field: "title", direction: "asc" },
  columns: [
    { field: "title", type: "string", searchable: true, sortable: true },
    { field: "code", type: "string", searchable: true, sortable: true },
    {
      field: "documentType",
      type: "enum",
      enumValues: ["PR", "RFQ", "PO", "GRN", "INV", "GENERAL"] as const,
      filterable: true,
      sortable: true,
    },
    { field: "isDefault", type: "boolean", filterable: true, sortable: true },
    { field: "isActive", type: "boolean", filterable: true, sortable: true },
  ],
  queryAliases: activeOnlyAlias,
});
