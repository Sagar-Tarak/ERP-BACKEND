import { createMasterController } from "../../../shared/http/master-controller";
import * as service from "./departments.service";

export const { list, lookup, getById, create, update, remove } =
  createMasterController({
    list: service.listDepartments,
    lookup: service.lookupDepartments,
    get: service.getDepartmentById,
    create: (companyId, data) => service.createDepartment(companyId, data),
    update: service.updateDepartment,
    remove: service.deleteDepartment,
  });
