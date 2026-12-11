import { Router } from "express";
import { requireAuth, requireCompany, requireRole } from "../../../middleware/auth";
import * as controller from "./taxes.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/rates", controller.listRates);
router.post(
  "/rates",
  requireRole("owner", "admin", "purchase_manager", "accounts"),
  controller.createRate
);
router.put(
  "/rates/:id",
  requireRole("owner", "admin", "purchase_manager", "accounts"),
  controller.updateRate
);
router.delete(
  "/rates/:id",
  requireRole("owner", "admin", "accounts"),
  controller.removeRate
);

router.get("/groups", controller.listGroups);
router.post(
  "/groups",
  requireRole("owner", "admin", "purchase_manager", "accounts"),
  controller.createGroup
);
router.delete(
  "/groups/:id",
  requireRole("owner", "admin", "accounts"),
  controller.removeGroup
);

export default router;
