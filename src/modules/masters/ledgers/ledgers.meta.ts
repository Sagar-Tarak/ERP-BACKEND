import {
  lookup,
  select,
  decimal,
  name,
  active,
  description,
  text,
  flag,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const ledgersMeta = defineMasterMeta({
  key: "ledgers",
  label: "Ledger accounts",
  domain: "accounts",
  fields: [
    name,
    text("shortName", "Short name"),
    flag("isBlocked", "Blocked"),
    flag("costCenterRequired", "Cost center required"),
    lookup("groupId", "Account group", "account-groups", true),
    decimal("openingBalance", "Opening balance"),
    select("openingBalanceType", "Opening balance type", ["debit", "credit"]),
    description,
    active,
  ],
});
