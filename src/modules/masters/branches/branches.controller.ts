import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./branches.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listBranches,
    lookup: service.lookupBranches,
    get: service.getBranchById,
    create: service.createBranch,
    update: service.updateBranch,
    remove: service.deleteBranch,
  });
