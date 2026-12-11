import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
} from "../../../middleware/auth";
import * as controller from "./suppliers.controller";

const router = Router();
router.use(requireAuth, requireCompany);

const canWrite = requireRole(
  "owner",
  "admin",
  "purchase_manager",
  "purchase_officer"
);
const canDelete = requireRole("owner", "admin", "purchase_manager");

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post("/", canWrite, controller.create);
router.put("/:id", canWrite, controller.update);
router.delete("/:id", canDelete, controller.remove);

router.post("/:supplierId/contacts", canWrite, controller.addContact);
router.delete(
  "/:supplierId/contacts/:contactId",
  canDelete,
  controller.removeContact
);

router.post("/:supplierId/addresses", canWrite, controller.addAddress);
router.delete(
  "/:supplierId/addresses/:addressId",
  canDelete,
  controller.removeAddress
);

router.post("/:supplierId/items", canWrite, controller.upsertItem);
router.delete("/:supplierId/items/:itemId", canDelete, controller.removeItem);

export default router;
