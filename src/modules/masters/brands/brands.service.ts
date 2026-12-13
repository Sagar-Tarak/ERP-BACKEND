import { createMasterService } from "../../../shared/db/master-service";
import { brandsQueryConfig } from "./brands.query.config";
import type { CreateBrandInput, UpdateBrandInput } from "./brands.schema";

const service = createMasterService({
  model: "brands",
  label: "Brand",
  query: brandsQueryConfig,
  lookup: {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  },
  create: (tx, companyId, data: CreateBrandInput) =>
    tx.brands.create({ data: { id: crypto.randomUUID(), companyId, ...data } }),
  update: (tx, companyId, id, data: UpdateBrandInput) =>
    tx.brands.update({
      where: { id, companyId, deletedAt: null },
      data: { ...data, updatedAt: new Date() },
    }),
});
export const {
  list: listBrands,
  lookup: lookupBrands,
  get: getBrand,
  create: createBrand,
  update: updateBrand,
  remove: deleteBrand,
} = service;
