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
import * as controller from "./terms-and-conditions.controller";
import * as schema from "./terms-and-conditions.schema";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("terms_and_conditions"));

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
  requirePermission("masters:finance:write"),
  validateBody(schema.createTermsSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:write"),
  validateBody(schema.updateTermsSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:delete"),
  controller.remove,
);

export default router;
