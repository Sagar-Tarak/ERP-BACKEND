import {
  text,
  select,
  flag,
  name,
  active,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const termsAndConditionsMeta = defineMasterMeta({
  key: "terms-and-conditions",
  label: "Terms & conditions",
  domain: "finance",
  fields: [
    text("title", "Title", true),
    select("documentType", "Document type", [
      "GENERAL",
      "PR",
      "RFQ",
      "PO",
      "GRN",
      "INV",
    ]),
    { name: "content", label: "Content", widget: "textarea", required: true },
    flag("isDefault", "Default"),
    active,
  ],
});
