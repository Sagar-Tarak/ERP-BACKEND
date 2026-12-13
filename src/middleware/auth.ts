import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { loadAuthority } from "../core/access/load-authority";
import type { CompanyRole } from "../config/permissions";
import { fail } from "../shared/http/response";
import { setRequestContextValues } from "../shared/context/request-context";

export type { CompanyRole };

/**
 * Verifies the better-auth session and attaches `res.locals.user` & `res.locals.session`.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    fail(res, 401, "Unauthorized");
    return;
  }

  res.locals.user = session.user;
  res.locals.session = session.session;
  setRequestContextValues({ userId: session.user.id });
  next();
}

/** Tenant context is resolved by the server; headers can never select another company. */
export async function requestAuthority(res: Response) {
  if (!res.locals.authoritySnapshot)
    res.locals.authoritySnapshot = await loadAuthority(res.locals.user.id);
  return res.locals.authoritySnapshot;
}
export async function requireCompany(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!res.locals.user) {
    fail(res, 401, "Unauthorized");
    return;
  }
  const { member, contextError } = await requestAuthority(res);
  if (contextError) {
    fail(res, 409, contextError);
    return;
  }
  if (!member) {
    fail(res, 403, "No active company membership");
    return;
  }
  const requested = req.headers["x-company-id"] ?? req.query.companyId;
  if (requested && requested !== member.companyId) {
    fail(res, 403, "Company context mismatch");
    return;
  }
  res.locals.companyId = member.companyId;
  res.locals.companyRole = member.role;
  setRequestContextValues({
    companyId: member.companyId,
    companyRole: member.role,
    timezone: member.companies.timezone,
  });
  next();
}
/** Super-admin guard — must be used after requireAuth. */
export async function requireSuperAdmin(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (
    !res.locals.user ||
    !(await requestAuthority(res)).authority.isSuperAdmin
  ) {
    fail(res, 403, "Forbidden: super admin access required");
    return;
  }
  next();
}
export function requirePermission(permission: string) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!res.locals.authoritySnapshot?.authority.can(permission)) {
      fail(res, 403, "Forbidden: insufficient permissions");
      return;
    }
    next();
  };
}

export function requireAnyPermission(permissions: string[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const authority = res.locals.authoritySnapshot?.authority;
    if (
      !authority ||
      !permissions.some((permission) => authority.can(permission))
    ) {
      fail(res, 403, "Forbidden: insufficient permissions");
      return;
    }
    next();
  };
}
