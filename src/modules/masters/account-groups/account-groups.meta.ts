import {
  lookup,
  select,
  name,
  active,
  description,
  text,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const accountGroupsMeta = defineMasterMeta({
  key: "account-groups",
  label: "Account groups",
  domain: "accounts",
  fields: [
    name,
    {
      ...select("nature", "Nature", [
        "asset",
        "liability",
        "equity",
        "income",
        "expense",
      ]),
      required: true,
      createOnly: true,
      updateable: false,
    },
    lookup("parentId", "Parent group", "account-groups"),
    {
      ...select("standardBalanceType", "Standard balance type", [
        "debit",
        "credit",
      ]),
      initialValue: undefined,
    },
    text("scheduleNumber", "Schedule number"),
    description,
    active,
  ],
});
