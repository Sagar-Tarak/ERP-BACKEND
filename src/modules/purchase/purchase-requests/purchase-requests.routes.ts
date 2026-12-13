import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import { idParamSchema } from "../../../shared/validation/common.schemas";
import {
  listQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from "../../../shared/validation/validate";
import * as controller from "./purchase-requests.controller";
import {
  createPurchaseRequestSchema,
  rejectPurchaseRequestSchema,
  updatePurchaseRequestSchema,
} from "./purchase-requests.schema";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("purchase_requests"));

router.get(
  "/",
  requirePermission("pr:read"),
  validateQuery(listQuerySchema),
  controller.list,
);
router.get(
  "/:id",
  requirePermission("pr:read"),
  validateParams(idParamSchema),
  controller.getById,
);
router.post(
  "/",
  requirePermission("pr:create"),
  validateBody(createPurchaseRequestSchema),
  controller.create,
);
router.put(
  "/:id",
  requirePermission("pr:update"),
  validateParams(idParamSchema),
  validateBody(updatePurchaseRequestSchema),
  controller.update,
);
router.post(
  "/:id/submit",
  requirePermission("pr:update"),
  validateParams(idParamSchema),
  controller.submit,
);
router.post(
  "/:id/approve",
  requirePermission("pr:approve"),
  validateParams(idParamSchema),
  controller.approve,
);
router.post(
  "/:id/reject",
  requirePermission("pr:approve"),
  validateParams(idParamSchema),
  validateBody(rejectPurchaseRequestSchema),
  controller.reject,
);
router.post(
  "/:id/cancel",
  requirePermission("pr:update"),
  validateParams(idParamSchema),
  controller.cancel,
);

export default router;
