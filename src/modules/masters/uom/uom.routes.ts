import { Router } from "express";
import { requireAuth, requireCompany, requireRole } from "../../../middleware/auth";
import * as controller from "./uom.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/", controller.list);
router.post(
  "/",
  requireRole("owner", "admin", "purchase_manager", "purchase_officer"),
  controller.create
);
router.put(
  "/:id",
  requireRole("owner", "admin", "purchase_manager", "purchase_officer"),
  controller.update
);
router.delete(
  "/:id",
  requireRole("owner", "admin", "purchase_manager"),
  controller.remove
);

router.get("/conversions", controller.listConversions);
router.post(
  "/conversions",
  requireRole("owner", "admin", "purchase_manager", "purchase_officer"),
  controller.upsertConversion
);
router.delete(
  "/conversions/:id",
  requireRole("owner", "admin", "purchase_manager"),
  controller.removeConversion
);

export default router;
