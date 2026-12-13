import { createMasterService } from "../../../shared/db/master-service";
import { currenciesQueryConfig } from "./currencies.query.config";
import type {
  CreateCurrencyInput,
  UpdateCurrencyInput,
} from "./currencies.schema";

const service = createMasterService({
  model: "currencies",
  label: "Currency",
  query: currenciesQueryConfig,
  lookup: {
    select: { id: true, name: true, code: true, symbol: true },
    searchFields: ["name", "code"],
  },
  create: (tx, companyId, data: CreateCurrencyInput) =>
    tx.currencies.create({
      data: { id: crypto.randomUUID(), companyId, ...data },
    }),
  update: (tx, companyId, id, data: UpdateCurrencyInput) =>
    tx.currencies.update({
      where: { id, companyId, deletedAt: null },
      data: { ...data, updatedAt: new Date() },
    }),
});
export const {
  list: listCurrencies,
  lookup: lookupCurrencies,
  get: getCurrency,
  create: createCurrency,
  update: updateCurrency,
  remove: deleteCurrency,
} = service;
