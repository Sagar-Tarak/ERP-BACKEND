import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./suppliers.service";

export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listSuppliers(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getSupplierById(
    res.locals.companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createSupplier(
    res.locals.companyId,
    res.locals.user.id,
    req.body,
  );
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateSupplier(
    res.locals.companyId,
    String(res.locals.validatedParams?.id),
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteSupplier(
    res.locals.companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export async function addContact(req: Request, res: Response) {
  const record = await service.addContact(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    req.body,
  );
  created(res, record);
}

export async function removeContact(_req: Request, res: Response) {
  const record = await service.removeContact(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.contactId),
  );
  ok(res, record);
}

// ─── Addresses ────────────────────────────────────────────────────────────────

export async function addAddress(req: Request, res: Response) {
  const record = await service.addAddress(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    req.body,
  );
  created(res, record);
}

export async function removeAddress(_req: Request, res: Response) {
  const record = await service.removeAddress(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.addressId),
  );
  ok(res, record);
}

// ─── Supplier Items ───────────────────────────────────────────────────────────

export async function upsertItem(req: Request, res: Response) {
  const record = await service.upsertSupplierItem(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    req.body,
  );
  created(res, record);
}

export async function removeItem(_req: Request, res: Response) {
  const record = await service.removeSupplierItem(
    res.locals.companyId,
    String(res.locals.validatedParams?.supplierId),
    String(res.locals.validatedParams?.itemId),
  );
  ok(res, record);
}
