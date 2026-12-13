import { uomMeta } from "../../modules/masters/uom/uom.meta";
import { categoriesMeta } from "../../modules/masters/categories/categories.meta";
import { departmentsMeta } from "../../modules/masters/departments/departments.meta";
import { costCentersMeta } from "../../modules/masters/cost-centers/cost-centers.meta";
import { warehousesMeta } from "../../modules/masters/warehouses/warehouses.meta";
import { paymentTermsMeta } from "../../modules/masters/payment-terms/payment-terms.meta";
import { taxesMeta } from "../../modules/masters/taxes/taxes.meta";
import { itemsMeta } from "../../modules/masters/items/items.meta";
import { suppliersMeta } from "../../modules/masters/suppliers/suppliers.meta";
import { accountGroupsMeta } from "../../modules/masters/account-groups/account-groups.meta";
import { ledgersMeta } from "../../modules/masters/ledgers/ledgers.meta";
import { bankAccountsMeta } from "../../modules/masters/bank-accounts/bank-accounts.meta";
import { budgetsMeta } from "../../modules/masters/budgets/budgets.meta";
import { statesMeta } from "../../modules/masters/states/states.meta";
import { branchesMeta } from "../../modules/masters/branches/branches.meta";
import { hsnCodesMeta } from "../../modules/masters/hsn-codes/hsn-codes.meta";
import { sacCodesMeta } from "../../modules/masters/sac-codes/sac-codes.meta";
import { termsAndConditionsMeta } from "../../modules/masters/terms-and-conditions/terms-and-conditions.meta";
import { reasonsMeta } from "../../modules/masters/reasons/reasons.meta";
import { brandsMeta } from "../../modules/masters/brands/brands.meta";
import { taxSectionsMeta } from "../../modules/masters/tax-sections/tax-sections.meta";
import { tdsPayeeCategoriesMeta } from "../../modules/masters/tds-payee-categories/tds-payee-categories.meta";
import { tdsNaturesMeta } from "../../modules/masters/tds-natures/tds-natures.meta";
import { currenciesMeta } from "../../modules/masters/currencies/currencies.meta";
import { storageLocationsMeta } from "../../modules/masters/storage-locations/storage-locations.meta";
import { exchangeRatesMeta } from "../../modules/masters/exchange-rates/exchange-rates.meta";
import { tdsPayeeRatesMeta } from "../../modules/masters/tds-payee-rates/tds-payee-rates.meta";
import type { ResourceMeta } from "./meta.types";

const resources = [
  uomMeta,
  categoriesMeta,
  departmentsMeta,
  costCentersMeta,
  warehousesMeta,
  paymentTermsMeta,
  taxesMeta,
  itemsMeta,
  suppliersMeta,
  accountGroupsMeta,
  ledgersMeta,
  bankAccountsMeta,
  budgetsMeta,
  statesMeta,
  branchesMeta,
  hsnCodesMeta,
  sacCodesMeta,
  termsAndConditionsMeta,
  reasonsMeta,
  brandsMeta,
  taxSectionsMeta,
  tdsPayeeCategoriesMeta,
  tdsNaturesMeta,
  currenciesMeta,
  storageLocationsMeta,
  exchangeRatesMeta,
  tdsPayeeRatesMeta,
];
export const RESOURCE_REGISTRY: Record<string, ResourceMeta> =
  Object.fromEntries(resources.map((resource) => [resource.key, resource]));
