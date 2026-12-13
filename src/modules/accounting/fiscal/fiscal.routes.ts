import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import { idParamSchema } from "../../../shared/validation/common.schemas";
import * as controller from "./fiscal.controller";
import { createYearSchema } from "./fiscal.schema";
const router = Router();
router.use(requireAuth, requireCompany);
router.get(
  "/",
  requirePermission("accounting:read"),
  validateQuery(listQuerySchema),
  controller.list,
);
router.post(
  "/",
  requirePermission("accounting:update"),
  validateBody(createYearSchema),
  controller.create,
);
router.patch(
  "/:id/activate",
  requirePermission("accounting:update"),
  validateParams(idParamSchema),
  controller.activate,
);
router.patch(
  "/:id/lock",
  requirePermission("accounting:update"),
  validateParams(idParamSchema),
  controller.lock,
);
router.patch(
  "/:id/close",
  requirePermission("accounting:update"),
  validateParams(idParamSchema),
  controller.close,
);
router.patch(
  "/:yearId/periods/:periodId/:action",
  requirePermission("accounting:update"),
  validateParams(
    z.object({
      yearId: idParamSchema.shape.id,
      periodId: idParamSchema.shape.id,
      action: z.enum(["lock", "unlock"]),
    }),
  ),
  controller.periodLock,
);
export default router;
