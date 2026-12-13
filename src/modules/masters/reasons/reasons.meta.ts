import {
  select,
  name,
  active,
  description,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const reasonsMeta = defineMasterMeta({
  key: "reasons",
  label: "Reasons",
  domain: "inventory",
  fields: [
    name,
    select("category", "Category", [
      "general",
      "cancellation",
      "rejection",
      "return",
    ]),
    description,
    active,
  ],
});
