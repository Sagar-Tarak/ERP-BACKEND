import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { prisma } from "../db/prisma";
import { env } from "../config/env";
import { ROLE_PERMISSIONS, type CompanyRole } from "../config/permissions";
import { fail } from "../shared/http/response";
import { setRequestContextValues } from "../shared/context/request-context";

export { ROLE_PERMISSIONS, type CompanyRole };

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

/**
 * Verifies `x-company-id` header (or `companyId` query) and confirms the
 * authenticated user is an active member of that company.
 */
type Membership = {
  role: CompanyRole;
  isActive: boolean;
  companies: { isActive: boolean; timezone: string };
};

export function createRequireCompany(
  findMembership: (
    companyId: string,
    userId: string,
  ) => Promise<Membership | null>,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user;
    if (!user) {
      fail(res, 401, "Unauthorized");
      return;
    }

    const headerVal = req.headers["x-company-id"];
    const queryVal = req.query.companyId;
    const companyId =
      typeof headerVal === "string" && headerVal.trim()
        ? headerVal.trim()
        : typeof queryVal === "string" && queryVal.trim()
          ? queryVal.trim()
          : null;

    if (!companyId) {
      fail(res, 400, "Missing x-company-id header");
      return;
    }

    const membership = await findMembership(companyId, user.id);

    if (!membership || !membership.isActive || !membership.companies.isActive) {
      fail(res, 403, "Forbidden: no active access to this company");
      return;
    }

    res.locals.companyId = companyId;
    res.locals.companyRole = membership.role;
    setRequestContextValues({
      companyId,
      companyRole: membership.role,
      timezone: membership.companies.timezone,
    });
    next();
  };
}

export const requireCompany = createRequireCompany((companyId, userId) =>
  prisma.companyUsers.findFirst({
    where: { companyId, userId },
    select: {
      role: true,
      isActive: true,
      companies: { select: { isActive: true, timezone: true } },
    },
  }),
);

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return env.SUPER_ADMIN_EMAILS.has(email.toLowerCase());
}

/**
 * Super-admin guard — must be used after `requireAuth`.
 */
export function requireSuperAdmin(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = res.locals.user;
  if (!user || !isSuperAdminEmail(user.email)) {
    fail(res, 403, "Forbidden: super admin access required");
    return;
  }
  next();
}

export function requirePermission(permission: string) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const role = res.locals.companyRole;
    if (!role || !ROLE_PERMISSIONS[role]?.includes(permission)) {
      fail(res, 403, "Forbidden: insufficient role permissions");
      return;
    }
    next();
  };
}
