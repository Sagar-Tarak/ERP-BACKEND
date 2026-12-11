import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
} from "../../../middleware/auth";
import * as controller from "./payment-terms.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/", controller.list);
router.post(
  "/",
  requireRole("owner", "admin", "purchase_manager", "accounts"),
  controller.create
);
router.put(
  "/:id",
  requireRole("owner", "admin", "purchase_manager", "accounts"),
  controller.update
);
router.delete(
  "/:id",
  requireRole("owner", "admin", "accounts"),
  controller.remove
);

export default router;
