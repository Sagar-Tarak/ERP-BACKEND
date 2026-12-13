import type { Request, Response } from "express";
import { requestAuthority } from "../../middleware/auth";
import { created, ok } from "../../shared/http/response";
import * as service from "./companies.service";
import {
  getAccountingSettings,
  updateAccountingSettings,
  updateAccountingSettingsSchema,
} from "./accounting-settings.service";
import { optionalPagination } from "../../shared/db/pagination";

export async function getStats(_req: Request, res: Response) {
  const stats = await service.getPlatformStats();
  ok(res, stats);
}

export async function listMyCompanies(_req: Request, res: Response) {
  const user = res.locals.user;
  if ((await requestAuthority(res)).authority.isSuperAdmin) {
    const data = await service.listAllCompanies(
      optionalPagination(res.locals.validatedQuery),
    );
    ok(res, data);
    return;
  }
  const rows = await service.listUserCompanies(user.id);
  ok(
    res,
    rows.map((r) => ({ ...r.company, role: r.role })),
  );
}

export async function create(req: Request, res: Response) {
  const user = res.locals.user;
  const data = req.body;

  const company = await service.createCompany(user.id, data);
  created(res, company);
}

export async function updateById(req: Request, res: Response) {
  const data = req.body;

  const updated = await service.updateCompany(
    res.locals.validatedParams.id,
    data,
  );
  ok(res, updated);
}

export async function setStatus(req: Request, res: Response) {
  const data = req.body;

  const updated = await service.setCompanyStatus(
    res.locals.validatedParams.id,
    data.isActive,
  );
  ok(res, updated);
}

export async function inviteAsSuperAdmin(req: Request, res: Response) {
  const user = res.locals.user;
  const data = req.body;

  const invite = await service.createInvitation(
    res.locals.validatedParams.id,
    user.id,
    data,
  );
  created(res, invite);
}

export async function getCurrent(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const role = res.locals.companyRole;
  const company = await service.getCompanyById(companyId);
  ok(res, { ...company, role });
}

export async function updateCurrent(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const updated = await service.updateCompany(companyId, data);
  ok(res, updated);
}

export async function listMembers(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const members = await service.listMembers(
    companyId,
    optionalPagination(res.locals.validatedQuery),
  );
  ok(res, members);
}

export async function updateMember(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const updated = await service.updateMember(
    companyId,
    res.locals.validatedParams.memberId,
    data,
    res.locals.user.id,
  );
  ok(res, updated);
}

export async function listInvitations(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const rows = await service.listInvitations(
    companyId,
    optionalPagination(res.locals.validatedQuery),
  );
  ok(res, rows);
}

export async function createInvitation(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const invite = await service.createInvitation(companyId, user.id, data);
  created(res, invite);
}

export async function revokeInvitation(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const updated = await service.revokeInvitation(
    companyId,
    res.locals.validatedParams.id,
  );
  ok(res, updated);
}

export async function acceptInvitation(req: Request, res: Response) {
  const user = res.locals.user;
  const member = await service.acceptInvitation(
    res.locals.validatedParams.token,
    user,
  );
  ok(res, member);
}

export async function getCompanyAccountingSettings(
  _req: Request,
  res: Response,
) {
  const companyId = res.locals.companyId;
  const settings = await getAccountingSettings(companyId);
  ok(res, settings);
}

export async function updateCompanyAccountingSettings(
  req: Request,
  res: Response,
) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const settings = await updateAccountingSettings(companyId, user.id, data);
  ok(res, settings);
}

export async function getById(req: Request, res: Response) {
  const details = await service.getCompanyDetails(
    res.locals.validatedParams.id,
  );
  ok(res, details);
}

export async function createUserAsSuperAdmin(req: Request, res: Response) {
  const user = res.locals.user;
  const data = req.body;

  const member = await service.createCompanyUser(
    res.locals.validatedParams.id,
    user.id,
    data,
  );
  created(res, member);
}

export async function updateUserAsSuperAdmin(req: Request, res: Response) {
  const data = req.body;

  const updated = await service.updateMember(
    res.locals.validatedParams.id,
    res.locals.validatedParams.memberId,
    data,
    res.locals.user.id,
  );
  ok(res, updated);
}
