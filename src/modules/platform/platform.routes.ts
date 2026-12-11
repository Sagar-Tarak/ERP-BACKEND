import { Router } from "express";
import { requireAuth, requireSuperAdmin } from "../../middleware/auth";
import * as controller from "./platform.controller";

const router = Router();

router.use(requireAuth, requireSuperAdmin);

// Plans
router.get("/plans", controller.listPlans);
router.post("/plans", controller.createPlan);
router.put("/plans/:id", controller.updatePlan);
router.delete("/plans/:id", controller.deletePlan);

// Subscriptions
router.get("/subscriptions", controller.listSubscriptions);
router.post("/subscriptions", controller.assignSubscription);

// Features & Per-company Overrides
router.get("/features", controller.listFeatures);
router.post("/features", controller.createFeature);
router.get("/companies/:companyId/overrides", controller.listCompanyOverrides);
router.put("/companies/:companyId/overrides", controller.upsertCompanyOverride);

// Audit Logs
router.get("/audit-logs", controller.listAuditLogs);

export default router;
