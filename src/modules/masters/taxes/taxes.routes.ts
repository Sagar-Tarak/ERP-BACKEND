import { idParamSchema } from "../../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./taxes.schema";
import {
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

router.get("/rates", validateQuery(listQuerySchema), controller.listRates);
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
  requirePermission("masters:accounts:write"),
  controller.removeRate,
);

router.get("/groups", validateQuery(listQuerySchema), controller.listGroups);
router.post(
  "/groups",
  requirePermission("masters:finance:write"),
  validateBody(schema.taxGroupSchema),
  controller.createGroup,
);
router.delete(
  "/groups/:id",
  validateParams(idParamSchema),
  requirePermission("masters:accounts:write"),
  controller.removeGroup,
);

export default router;
