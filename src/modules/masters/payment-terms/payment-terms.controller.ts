import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./payment-terms.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listPaymentTerms,
    lookup: service.lookupPaymentTerms,
    get: service.getPaymentTermById,
    create: service.createPaymentTerm,
    update: service.updatePaymentTerm,
    remove: service.deletePaymentTerm,
  });
