import type { MetaField } from "./meta.types";

export const text = (
  name: string,
  label: string,
  required = false,
): MetaField => ({
  name,
  label,
  widget: "text",
  required,
});
export const lookup = (
  name: string,
  label: string,
  endpoint: string,
  required = false,
): MetaField => ({
  name,
  label,
  widget: "async-select",
  lookupEndpoint: `/masters/${endpoint}/lookup`,
  required,
});
export const select = (
  name: string,
  label: string,
  values: string[],
  initialValue = values[0],
): MetaField => ({
  name,
  label,
  widget: "select",
  options: values.map((value) => ({ value, label: value })),
  initialValue,
});
export const decimal = (
  name: string,
  label: string,
  required = false,
): MetaField => ({
  name,
  label,
  widget: "decimal",
  required,
});
export const flag = (
  name: string,
  label: string,
  initialValue = false,
): MetaField => ({ name, label, widget: "switch", initialValue });
export const name = text("name", "Name", true);
export const active = flag("isActive", "Active", true);
export const code = text("code", "Code", true);
export const description = text("description", "Description");
