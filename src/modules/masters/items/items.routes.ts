import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./items.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./items.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("items"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(z.object({ id: z.string().trim().min(1) })),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:inventory:write"),
  validateBody(schema.createItemSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:write"),
  validateBody(schema.updateItemSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:delete"),
  controller.remove,
);

export default router;
