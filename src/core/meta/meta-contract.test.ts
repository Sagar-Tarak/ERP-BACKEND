import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { RESOURCE_REGISTRY } from "./resource-registry";

const schemas: Record<string, [string, string]> = {
  uom: ["createUomSchema", "updateUomSchema"],
  taxes: ["taxRateSchema", "updateTaxRateSchema"],
  warehouses: ["createWarehouseSchema", "updateWarehouseSchema"],
  "payment-terms": ["createPaymentTermSchema", "updatePaymentTermSchema"],
  departments: ["createDepartmentSchema", "updateDepartmentSchema"],
  "cost-centers": ["createCostCenterSchema", "updateCostCenterSchema"],
  budgets: ["createBudgetSchema", "updateBudgetSchema"],
  categories: ["createCategorySchema", "updateCategorySchema"],
  items: ["createItemSchema", "updateItemSchema"],
  suppliers: ["createSupplierSchema", "updateSupplierSchema"],
  "account-groups": ["createAccountGroupSchema", "updateAccountGroupSchema"],
  ledgers: ["createLedgerSchema", "updateLedgerSchema"],
  "bank-accounts": ["createBankAccountSchema", "updateBankAccountSchema"],
  states: ["createStateSchema", "updateStateSchema"],
  branches: ["createBranchSchema", "updateBranchSchema"],
  "hsn-codes": ["createHsnCodeSchema", "updateHsnCodeSchema"],
  "sac-codes": ["createSacCodeSchema", "updateSacCodeSchema"],
  "terms-and-conditions": ["createTermsSchema", "updateTermsSchema"],
  reasons: ["createReasonSchema", "updateReasonSchema"],
  brands: ["createBrandSchema", "updateBrandSchema"],
  "tax-sections": ["createTaxSectionSchema", "updateTaxSectionSchema"],
  "tds-payee-categories": [
    "createTdsPayeeCategorySchema",
    "updateTdsPayeeCategorySchema",
  ],
  "tds-natures": ["createTdsNatureSchema", "updateTdsNatureSchema"],
  currencies: ["createCurrencySchema", "updateCurrencySchema"],
  "storage-locations": [
    "createStorageLocationSchema",
    "updateStorageLocationSchema",
  ],
  "exchange-rates": ["createExchangeRateSchema", "updateExchangeRateSchema"],
  "tds-payee-rates": ["createTdsPayeeRateSchema", "updateTdsPayeeRateSchema"],
};

describe("master metadata contracts", () => {
  for (const [key, [createName, updateName]] of Object.entries(schemas)) {
    test(`${key} fields and permissions match the backend`, async () => {
      const meta = RESOURCE_REGISTRY[key];
      const schema = await import(`../../modules/masters/${key}/${key}.schema`);
      const create = schema[createName].shape;
      const update = schema[updateName].shape;
      const fieldNames = new Set(meta.fields.map((field) => field.name));
      for (const field of meta.fields) {
        expect(create[field.name]).toBeDefined();
        if (!field.createOnly && field.updateable !== false)
          expect(update[field.name]).toBeDefined();
      }
      for (const [field, validator] of Object.entries(create)) {
        if (!(validator as { isOptional(): boolean }).isOptional())
          expect(fieldNames.has(field)).toBe(true);
      }
      const routes = readFileSync(
        new URL(
          `../../modules/masters/${key}/${key}.routes.ts`,
          import.meta.url,
        ),
        "utf8",
      );
      expect(routes).toContain(`"${meta.permissions.create}"`);
      if (meta.permissions.delete)
        expect(routes).toContain(`"${meta.permissions.delete}"`);
    });
  }
});
