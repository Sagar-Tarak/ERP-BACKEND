import {
  activeOnlyAlias,
  defineQueryConfig,
} from "../../../shared/db/query-engine";
export const storageLocationsQueryConfig = defineQueryConfig({
  model: "storageLocations",
  softDelete: true,
  defaultSort: { field: "name", direction: "asc" },
  columns: [
    { field: "code", type: "string", searchable: true, sortable: true },
    { field: "name", type: "string", searchable: true, sortable: true },
    { field: "warehouseId", type: "string", filterable: true },
    {
      field: "locationType",
      type: "enum",
      enumValues: ["receiving", "storage", "quarantine", "dispatch"],
      filterable: true,
    },
    { field: "isActive", type: "boolean", filterable: true },
  ],
  queryAliases: activeOnlyAlias,
});
