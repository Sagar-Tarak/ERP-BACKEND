import { idParamSchema } from "../../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./departments.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./departments.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("departments"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.post(
  "/",
  requirePermission("masters:inventory:delete"),
  validateBody(schema.createDepartmentSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:inventory:delete"),
  validateBody(schema.updateDepartmentSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:delete"),
  controller.remove,
);

export default router;
