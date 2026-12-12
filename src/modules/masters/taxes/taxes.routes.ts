import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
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
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:finance:write"),
  validateBody(schema.updateTaxRateSchema),
  controller.updateRate,
);
router.delete(
  "/rates/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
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
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:accounts:write"),
  controller.removeGroup,
);

export default router;
