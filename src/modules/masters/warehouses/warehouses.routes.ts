import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
} from "../../../middleware/auth";
import * as controller from "./warehouses.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post(
  "/",
  requireRole("owner", "admin", "purchase_manager", "store_keeper"),
  controller.create
);
router.put(
  "/:id",
  requireRole("owner", "admin", "purchase_manager", "store_keeper"),
  controller.update
);
router.delete(
  "/:id",
  requireRole("owner", "admin", "purchase_manager"),
  controller.remove
);

export default router;
