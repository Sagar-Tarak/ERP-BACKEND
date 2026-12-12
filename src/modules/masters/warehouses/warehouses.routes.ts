import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./warehouses.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./warehouses.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("warehouses"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(z.object({ id: z.string().trim().min(1) })),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:warehouse:write"),
  validateBody(schema.createWarehouseSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:warehouse:write"),
  validateBody(schema.updateWarehouseSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:delete"),
  controller.remove,
);

export default router;
