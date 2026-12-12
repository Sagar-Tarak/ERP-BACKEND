import { idParamSchema } from "../../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./warehouses.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./warehouses.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("warehouses"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(idParamSchema),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:warehouse:write"),
  validateBody(schema.createWarehouseSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:warehouse:write"),
  validateBody(schema.updateWarehouseSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:inventory:delete"),
  controller.remove,
);

export default router;
