import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
} from "../../../middleware/auth";
import * as controller from "./departments.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/", controller.list);
router.post(
  "/",
  requireRole("owner", "admin", "purchase_manager"),
  controller.create
);
router.put(
  "/:id",
  requireRole("owner", "admin", "purchase_manager"),
  controller.update
);
router.delete(
  "/:id",
  requireRole("owner", "admin"),
  controller.remove
);

export default router;
