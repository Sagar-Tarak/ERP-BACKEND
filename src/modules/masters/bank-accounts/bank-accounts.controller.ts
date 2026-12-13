import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./bank-accounts.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listBankAccounts,
    lookup: service.lookupBankAccounts,
    get: service.getBankAccountById,
    create: (companyId, data, userId) =>
      service.createBankAccount(companyId, userId, data),
    update: service.updateBankAccount,
    remove: service.deleteBankAccount,
  });
