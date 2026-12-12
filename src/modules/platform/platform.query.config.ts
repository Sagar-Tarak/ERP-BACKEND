import { defineQueryConfig } from "../../shared/db/query-engine";
export const auditLogsQueryConfig = defineQueryConfig({
  model: "auditLogs",
  tenantScoped: false,
  defaultSort: { field: "createdAt", direction: "desc" },
  columns: [
    { field: "tableName", type: "string", searchable: true, filterable: true },
    { field: "action", type: "string", filterable: true },
  ],
});
