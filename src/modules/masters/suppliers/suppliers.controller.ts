import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createSupplierSchema,
  supplierAddressSchema,
  supplierContactSchema,
  updateSupplierSchema,
  upsertSupplierItemSchema,
} from "./suppliers.schema";
import * as service from "./suppliers.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const { page, limit, offset, search } = parsePagination(req.query);
  const rawStatus = req.query.status;
  const status =
    rawStatus === "active" ||
    rawStatus === "inactive" ||
    rawStatus === "blacklisted"
      ? rawStatus
      : undefined;

  const { rows, total } = await service.listSuppliers(companyId, {
    search,
    status,
    limit,
    offset,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.getSupplierById(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createSupplierSchema, req.body, res);
  if (!data) return;

  const record = await service.createSupplier(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateSupplierSchema, req.body, res);
  if (!data) return;

  const record = await service.updateSupplier(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteSupplier(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function addContact(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(supplierContactSchema, req.body, res);
  if (!data) return;

  const record = await service.addContact(
    companyId,
    String(req.params.supplierId),
    data
  );
  created(res, record);
}

export async function removeContact(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.removeContact(
    companyId,
    String(req.params.supplierId),
    String(req.params.contactId)
  );
  ok(res, record);
}

// ─── Addresses ────────────────────────────────────────────────────────────────

export async function addAddress(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(supplierAddressSchema, req.body, res);
  if (!data) return;

  const record = await service.addAddress(
    companyId,
    String(req.params.supplierId),
    data
  );
  created(res, record);
}

export async function removeAddress(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.removeAddress(
    companyId,
    String(req.params.supplierId),
    String(req.params.addressId)
  );
  ok(res, record);
}

// ─── Supplier Items ───────────────────────────────────────────────────────────

export async function upsertItem(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(upsertSupplierItemSchema, req.body, res);
  if (!data) return;

  const record = await service.upsertSupplierItem(
    companyId,
    String(req.params.supplierId),
    data
  );
  created(res, record);
}

export async function removeItem(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.removeSupplierItem(
    companyId,
    String(req.params.supplierId),
    String(req.params.itemId)
  );
  ok(res, record);
}
