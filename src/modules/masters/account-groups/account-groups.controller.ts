import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./account-groups.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listAccountGroups,
    lookup: service.lookupAccountGroups,
    get: service.getAccountGroupById,
    create: (companyId, data, userId) =>
      service.createAccountGroup(companyId, userId, data),
    update: service.updateAccountGroup,
    remove: service.deleteAccountGroup,
  });
