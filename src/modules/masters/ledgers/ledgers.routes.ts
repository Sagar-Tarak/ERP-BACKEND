import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
} from "../../../middleware/auth";
import * as controller from "./ledgers.controller";

const router = Router();
router.use(requireAuth, requireCompany);

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post(
  "/",
  requireRole("owner", "admin", "accounts"),
  controller.create
);
router.put(
  "/:id",
  requireRole("owner", "admin", "accounts"),
  controller.update
);
router.delete(
  "/:id",
  requireRole("owner", "admin", "accounts"),
  controller.remove
);

export default router;
