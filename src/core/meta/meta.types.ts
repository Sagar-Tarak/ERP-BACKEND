import type { AccessModule } from "../access/access.types";

export const META_WIDGETS = [
  "text",
  "textarea",
  "number",
  "decimal",
  "select",
  "async-select",
  "switch",
  "date",
] as const;
export type MetaWidget = (typeof META_WIDGETS)[number];
export type MetaDomain = "inventory" | "finance" | "warehouse" | "accounts";
export type MetaColumn = {
  key: string;
  header: string;
  type: string;
  sortable?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  enumValues?: string[];
  accessorFallback?: string[];
  displayPath?: string;
};
export type MetaField = {
  name: string;
  label: string;
  widget: MetaWidget;
  required?: boolean;
  initialValue?: unknown;
  options?: { value: string; label: string }[];
  lookupEndpoint?: string;
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
  createOnly?: boolean;
  updateable?: boolean;
};
export type ResourceMeta = {
  key: string;
  label: string;
  endpoint: string;
  domain: MetaDomain;
  permissions: {
    read: string;
    create?: string;
    update?: string;
    delete?: string;
  };
  pagination: { mode: "offset"; defaultPageSize: number; maxPageSize: number };
  columns: MetaColumn[];
  fields: MetaField[];
  noDelete?: boolean;
};
