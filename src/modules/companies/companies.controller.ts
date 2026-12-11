import type { Request, Response } from "express";
import { isSuperAdminEmail } from "../../middleware/auth";
import { created, ok } from "../../shared/http/response";
import { parseBody } from "../../shared/validation/validate";
import {
  createCompanySchema,
  createCompanyUserSchema,
  createInvitationSchema,
  updateCompanySchema,
  updateCompanyStatusSchema,
  updateMemberSchema,
} from "./companies.schema";
import * as service from "./companies.service";
import {
  getAccountingSettings,
  updateAccountingSettings,
  updateAccountingSettingsSchema,
} from "./accounting-settings.service";

export async function getStats(_req: Request, res: Response) {
  const stats = await service.getPlatformStats();
  ok(res, stats);
}

export async function listMyCompanies(_req: Request, res: Response) {
  const user = res.locals.user as { id: string; email?: string };
  if (isSuperAdminEmail(user.email)) {
    const data = await service.listAllCompanies();
    ok(res, data);
    return;
  }
  const rows = await service.listUserCompanies(user.id);
  ok(
    res,
    rows.map((r) => ({ ...r.company, role: r.role }))
  );
}

export async function create(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(createCompanySchema, req.body, res);
  if (!data) return;

  const company = await service.createCompany(user.id, data);
  created(res, company);
}

export async function updateById(req: Request, res: Response) {
  const data = parseBody(updateCompanySchema, req.body, res);
  if (!data) return;

  const updated = await service.updateCompany(String(req.params.id), data);
  ok(res, updated);
}

export async function setStatus(req: Request, res: Response) {
  const data = parseBody(updateCompanyStatusSchema, req.body, res);
  if (!data) return;

  const updated = await service.setCompanyStatus(
    String(req.params.id),
    data.isActive
  );
  ok(res, updated);
}

export async function inviteAsSuperAdmin(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(createInvitationSchema, req.body, res);
  if (!data) return;

  const invite = await service.createInvitation(
    String(req.params.id),
    user.id,
    data
  );
  created(res, invite);
}

export async function getCurrent(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const role = res.locals.companyRole as string;
  const company = await service.getCompanyById(companyId);
  ok(res, { ...company, role });
}

export async function updateCurrent(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateCompanySchema, req.body, res);
  if (!data) return;

  const updated = await service.updateCompany(companyId, data);
  ok(res, updated);
}

export async function listMembers(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const members = await service.listMembers(companyId);
  ok(res, members);
}

export async function updateMember(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateMemberSchema, req.body, res);
  if (!data) return;

  const updated = await service.updateMember(
    companyId,
    String(req.params.memberId),
    data
  );
  ok(res, updated);
}

export async function listInvitations(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const rows = await service.listInvitations(companyId);
  ok(res, rows);
}

export async function createInvitation(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createInvitationSchema, req.body, res);
  if (!data) return;

  const invite = await service.createInvitation(companyId, user.id, data);
  created(res, invite);
}

export async function revokeInvitation(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const updated = await service.revokeInvitation(
    companyId,
    String(req.params.id)
  );
  ok(res, updated);
}

export async function acceptInvitation(req: Request, res: Response) {
  const user = res.locals.user as { id: string; email: string };
  const member = await service.acceptInvitation(String(req.params.token), user);
  ok(res, member);
}

export async function getCompanyAccountingSettings(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const settings = await getAccountingSettings(companyId);
  ok(res, settings);
}

export async function updateCompanyAccountingSettings(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(updateAccountingSettingsSchema, req.body, res);
  if (!data) return;

  const settings = await updateAccountingSettings(companyId, user.id, data);
  ok(res, settings);
}

export async function getById(req: Request, res: Response) {
  const details = await service.getCompanyDetails(String(req.params.id));
  ok(res, details);
}

export async function createUserAsSuperAdmin(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(createCompanyUserSchema, req.body, res);
  if (!data) return;

  const member = await service.createCompanyUser(
    String(req.params.id),
    user.id,
    data
  );
  created(res, member);
}

export async function updateUserAsSuperAdmin(req: Request, res: Response) {
  const data = parseBody(updateMemberSchema, req.body, res);
  if (!data) return;

  const updated = await service.updateMember(
    String(req.params.id),
    String(req.params.memberId),
    data
  );
  ok(res, updated);
}
