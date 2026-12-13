import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import { lookupQuerySchema } from "../../../shared/db/lookup";
import { idParamSchema } from "../../../shared/validation/common.schemas";
import {
  listQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from "../../../shared/validation/validate";
import * as controller from "./branches.controller";
import * as schema from "./branches.schema";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("branches"));

router.get(
  "/lookup",
  requireAnyPermission(["masters:lookup", "masters:read"]),
  validateQuery(lookupQuerySchema),
  controller.lookup,
);
router.get(
  "/",
  requirePermission("masters:read"),
  validateQuery(listQuerySchema),
  controller.list,
);
router.get(
  "/:id",
  requirePermission("masters:read"),
  validateParams(idParamSchema),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:warehouse:write"),
  validateBody(schema.createBranchSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:warehouse:write"),
  validateBody(schema.updateBranchSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:warehouse:delete"),
  controller.remove,
);

export default router;
