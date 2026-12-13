import {
  text,
  lookup,
  select,
  decimal,
  name,
  flag,
} from "../../../core/meta/meta-fields";
import { defineMasterMeta } from "../../../core/meta/define-resource-meta";

export const suppliersMeta = defineMasterMeta({
  key: "suppliers",
  label: "Suppliers",
  domain: "inventory",
  fields: [
    name,
    text("panNumber", "PAN"),
    text("tanNumber", "TAN"),
    {
      ...select("taxRegType", "Tax registration type", [
        "regular",
        "composition",
        "unregistered",
        "sez",
        "overseas",
      ]),
      initialValue: undefined,
    },
    {
      ...select("vendorCategory", "Vendor category", [
        "manufacturer",
        "trader",
        "distributor",
        "service_provider",
        "importer",
      ]),
      initialValue: undefined,
    },
    lookup("stateId", "State", "states"),
    flag("isMsme", "MSME"),
    text("msmeRegistrationNo", "MSME registration number"),
    flag("isTdsApplicable", "TDS applicable"),
    ...["email", "phone", "website", "taxNumber", "paymentTerms"].map((key) =>
      text(key, key),
    ),
    lookup("paymentTermsId", "Payment terms", "payment-terms"),
    lookup("payableAccountId", "Payable account", "ledgers"),
    decimal("creditLimit", "Credit limit"),
    select("status", "Status", ["active", "inactive", "blacklisted"]),
    text("blacklistReason", "Blacklist reason"),
    text("notes", "Notes"),
  ],
});
