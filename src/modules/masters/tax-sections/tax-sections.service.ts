import { createMasterService } from "../../../shared/db/master-service";
import { taxSectionsQueryConfig } from "./tax-sections.query.config";
import type {
  CreateTaxSectionInput,
  UpdateTaxSectionInput,
} from "./tax-sections.schema";

const service = createMasterService({
  model: "taxSections",
  label: "Tax section",
  query: taxSectionsQueryConfig,
  lookup: {
    select: { id: true, name: true, code: true },
    searchFields: ["name", "code"],
  },
  create: (tx, companyId, data: CreateTaxSectionInput) =>
    tx.taxSections.create({
      data: { id: crypto.randomUUID(), companyId, ...data },
    }),
  update: (tx, companyId, id, data: UpdateTaxSectionInput) =>
    tx.taxSections.update({
      where: { id, companyId, deletedAt: null },
      data: { ...data, updatedAt: new Date() },
    }),
});
export const {
  list: listTaxSections,
  lookup: lookupTaxSections,
  get: getTaxSection,
  create: createTaxSection,
  update: updateTaxSection,
  remove: deleteTaxSection,
} = service;
