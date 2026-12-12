import { idParamSchema } from "../../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./account-groups.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./account-groups.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("account_groups"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.post(
  "/",
  requirePermission("masters:accounts:write"),
  validateBody(schema.createAccountGroupSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:accounts:write"),
  validateBody(schema.updateAccountGroupSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  requirePermission("masters:accounts:write"),
  controller.remove,
);

export default router;
