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
import * as schema from "./uom.schema";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./uom.controller";

const router = Router();
router.use(
  requireAuth,
  requireCompany,
  auditMutations((req) =>
    req.path.startsWith("/conversions")
      ? "uom_conversions"
      : "units_of_measure",
  ),
);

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
  "/conversions",
  requirePermission("masters:read"),
  validateQuery(listQuerySchema),
  controller.listConversions,
);
router.get(
  "/:id",
  requirePermission("masters:read"),
  validateParams(idParamSchema),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:inventory:write"),
  validateBody(schema.createUomSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:inventory:write"),
  validateBody(schema.updateUomSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:inventory:delete"),
  controller.remove,
);

router.post(
  "/conversions",
  requirePermission("masters:inventory:write"),
  validateBody(schema.createConversionSchema),
  controller.upsertConversion,
);
router.delete(
  "/conversions/:id",
  validateParams(idParamSchema),
  requirePermission("masters:inventory:delete"),
  controller.removeConversion,
);

export default router;
