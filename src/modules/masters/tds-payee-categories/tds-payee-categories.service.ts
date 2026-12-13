import { createMasterService } from "../../../shared/db/master-service";
import { tdsPayeeCategoriesQueryConfig } from "./tds-payee-categories.query.config";
import type {
  CreateTdsPayeeCategoryInput,
  UpdateTdsPayeeCategoryInput,
} from "./tds-payee-categories.schema";

const service = createMasterService({
  model: "tdsPayeeCategories",
  label: "TDS payee category",
  query: tdsPayeeCategoriesQueryConfig,
  lookup: {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  },
  create: (tx, companyId, data: CreateTdsPayeeCategoryInput) =>
    tx.tdsPayeeCategories.create({
      data: { id: crypto.randomUUID(), companyId, ...data },
    }),
  update: (tx, companyId, id, data: UpdateTdsPayeeCategoryInput) =>
    tx.tdsPayeeCategories.update({
      where: { id, companyId, deletedAt: null },
      data: { ...data, updatedAt: new Date() },
    }),
});
export const {
  list: listTdsPayeeCategories,
  lookup: lookupTdsPayeeCategories,
  get: getTdsPayeeCategory,
  create: createTdsPayeeCategory,
  update: updateTdsPayeeCategory,
  remove: deleteTdsPayeeCategory,
} = service;
