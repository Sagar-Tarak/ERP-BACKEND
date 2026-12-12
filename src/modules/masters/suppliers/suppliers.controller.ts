import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./suppliers.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const { page, limit, offset, search, sortOrder } = parsePagination(
    res.locals.validatedQuery,
  );
  const rawStatus = res.locals.validatedQuery.status;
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
    sortOrder,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.getSupplierById(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const record = await service.createSupplier(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateSupplier(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteSupplier(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function addContact(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.addContact(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    data,
  );
  created(res, record);
}

export async function removeContact(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.removeContact(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.contactId),
  );
  ok(res, record);
}

// ─── Addresses ────────────────────────────────────────────────────────────────

export async function addAddress(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.addAddress(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    data,
  );
  created(res, record);
}

export async function removeAddress(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.removeAddress(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.addressId),
  );
  ok(res, record);
}

// ─── Supplier Items ───────────────────────────────────────────────────────────

export async function upsertItem(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.upsertSupplierItem(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    data,
  );
  created(res, record);
}

export async function removeItem(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.removeSupplierItem(
    companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.itemId),
  );
  ok(res, record);
}
