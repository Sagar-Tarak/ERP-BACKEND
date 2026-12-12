import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./categories.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./categories.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("item_categories"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.post(
  "/",
  requirePermission("masters:inventory:write"),
  validateBody(schema.createCategorySchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:write"),
  validateBody(schema.updateCategorySchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:delete"),
  controller.remove,
);

export default router;
