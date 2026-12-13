import { idParamSchema } from "../../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import { lookupQuerySchema } from "../../../shared/db/lookup";
import * as schema from "./account-groups.schema";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./account-groups.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("account_groups"));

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
  requirePermission("masters:accounts:write"),
  validateBody(schema.createAccountGroupSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:accounts:write"),
  validateBody(schema.updateAccountGroupSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:accounts:delete"),
  controller.remove,
);

export default router;
