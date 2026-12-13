import {
  text,
  lookup,
  flag,
  name,
  active,
  code,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const bankAccountsMeta = defineMasterMeta({
  key: "bank-accounts",
  label: "Bank accounts",
  domain: "accounts",
  fields: [
    text("accountName", "Account name", true),
    text("bankName", "Bank", true),
    text("accountNumber", "Account number", true),
    text("ifscCode", "IFSC code"),
    text("swiftCode", "SWIFT code"),
    text("branch", "Branch"),
    text("bsrCode", "BSR code"),
    text("address", "Address"),
    text("city", "City"),
    text("postalCode", "Postal code"),
    lookup("ledgerAccountId", "Ledger account", "ledgers", true),
    flag("isDefault", "Default"),
    active,
  ],
});
