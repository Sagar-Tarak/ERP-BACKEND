import type { QueryConfig } from "../../../shared/db/query-engine";

export const purchaseRequestsQueryConfig: QueryConfig = {
  model: "purchaseRequests",
  softDelete: false,
  defaultSort: { field: "createdAt", direction: "desc" },
  columns: [
    { field: "prNumber", type: "string", sortable: true, searchable: true },
    { field: "title", type: "string", sortable: true, searchable: true },
    { field: "notes", type: "string", searchable: true },
    {
      field: "status",
      type: "enum",
      sortable: true,
      filterable: true,
      enumValues: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "cancelled",
        "converted",
      ],
    },
    {
      field: "priority",
      type: "enum",
      sortable: true,
      filterable: true,
      enumValues: ["low", "medium", "high", "urgent"],
    },
    { field: "departmentId", type: "string", filterable: true },
    { field: "costCenterId", type: "string", filterable: true },
    { field: "requiredDate", type: "date", sortable: true },
    { field: "estimatedAmount", type: "number", sortable: true },
    { field: "createdAt", type: "date", sortable: true },
  ],
};
