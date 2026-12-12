import { idParamSchema } from "../../shared/validation/common.schemas";
import { Router } from "express";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../shared/validation/validate";
import * as schema from "./platform.schema";
import { requireAuth, requireSuperAdmin } from "../../middleware/auth";
import * as controller from "./platform.controller";

const router = Router();

router.use(requireAuth, requireSuperAdmin);

// Plans
router.get("/plans", validateQuery(listQuerySchema), controller.listPlans);
router.post(
  "/plans",
  validateBody(schema.createPlanSchema),
  controller.createPlan,
);
router.put(
  "/plans/:id",
  validateParams(idParamSchema),
  validateBody(schema.updatePlanSchema),
  controller.updatePlan,
);
router.delete(
  "/plans/:id",
  validateParams(idParamSchema),
  controller.deletePlan,
);

// Subscriptions
router.get(
  "/subscriptions",
  validateQuery(listQuerySchema),
  controller.listSubscriptions,
);
router.post(
  "/subscriptions",
  validateBody(schema.assignSubscriptionSchema),
  controller.assignSubscription,
);

// Features & Per-company Overrides
router.get(
  "/features",
  validateQuery(listQuerySchema),
  controller.listFeatures,
);
router.post(
  "/features",
  validateBody(schema.createFeatureSchema),
  controller.createFeature,
);
router.get(
  "/companies/:companyId/overrides",
  validateQuery(listQuerySchema),
  validateParams(z.object({ companyId: z.string().trim().min(1) })),
  controller.listCompanyOverrides,
);
router.put(
  "/companies/:companyId/overrides",
  validateParams(z.object({ companyId: z.string().trim().min(1) })),
  validateBody(schema.upsertFeatureOverrideSchema),
  controller.upsertCompanyOverride,
);

// Audit Logs
router.get(
  "/audit-logs",
  validateQuery(listQuerySchema),
  controller.listAuditLogs,
);

export default router;
