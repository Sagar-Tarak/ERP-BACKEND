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
import * as schema from "./taxes.schema";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./taxes.controller";

const router = Router();
router.use(
  requireAuth,
  requireCompany,
  auditMutations((req) =>
    req.path.startsWith("/groups") ? "tax_groups" : "tax_rates",
  ),
);

router.get(
  "/rates/lookup",
  requireAnyPermission(["masters:lookup", "masters:read"]),
  validateQuery(lookupQuerySchema),
  controller.lookupRates,
);
router.get(
  "/rates",
  requirePermission("masters:read"),
  validateQuery(listQuerySchema),
  controller.listRates,
);
router.get(
  "/rates/:id",
  requirePermission("masters:read"),
  validateParams(idParamSchema),
  controller.getRateById,
);
router.post(
  "/rates",
  requirePermission("masters:finance:write"),
  validateBody(schema.taxRateSchema),
  controller.createRate,
);
router.put(
  "/rates/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:write"),
  validateBody(schema.updateTaxRateSchema),
  controller.updateRate,
);
router.delete(
  "/rates/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:delete"),
  controller.removeRate,
);

router.get(
  "/groups/lookup",
  requireAnyPermission(["masters:lookup", "masters:read"]),
  validateQuery(lookupQuerySchema),
  controller.lookupGroups,
);
router.get(
  "/groups",
  requirePermission("masters:read"),
  validateQuery(listQuerySchema),
  controller.listGroups,
);
router.get(
  "/groups/:id",
  requirePermission("masters:read"),
  validateParams(idParamSchema),
  controller.getGroupById,
);
router.post(
  "/groups",
  requirePermission("masters:finance:write"),
  validateBody(schema.taxGroupSchema),
  controller.createGroup,
);
router.delete(
  "/groups/:id",
  validateParams(idParamSchema),
  requirePermission("masters:finance:delete"),
  controller.removeGroup,
);

export default router;
