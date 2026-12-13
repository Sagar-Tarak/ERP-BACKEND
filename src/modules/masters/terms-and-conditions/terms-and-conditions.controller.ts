import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./terms-and-conditions.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listTerms,
    lookup: service.lookupTerms,
    get: service.getTermsById,
    create: service.createTerms,
    update: service.updateTerms,
    remove: service.deleteTerms,
  });
