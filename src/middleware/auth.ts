import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { prisma } from "../db/prisma";
import { env } from "../config/env";
import { fail } from "../shared/http/response";
import { setRequestContextValues } from "../shared/context/request-context";

export type CompanyRole =
  | "owner"
  | "admin"
  | "purchase_manager"
  | "purchase_officer"
  | "store_keeper"
  | "accounts"
  | "viewer";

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

export const ROLE_PERMISSIONS: Record<CompanyRole, string[]> = {
  owner: [
    "company:read",
    "company:update",
    "members:manage",
    "accounting:update",
    "masters:inventory:write",
    "masters:inventory:delete",
    "masters:finance:write",
    "masters:finance:delete",
    "masters:accounts:write",
    "masters:warehouse:write",
    "masters:read",
    "masters:create",
    "masters:update",
    "masters:delete",
    "code_config:read",
    "code_config:update",
    "pr:read",
    "pr:create",
    "pr:update",
    "rfq:read",
    "rfq:create",
    "rfq:update",
    "po:read",
    "po:create",
    "po:update",
    "po:approve",
    "grn:read",
    "grn:create",
    "grn:update",
    "invoices:read",
    "invoices:create",
    "payments:read",
    "payments:create",
  ],
  admin: [
    "company:read",
    "company:update",
    "members:manage",
    "accounting:update",
    "masters:inventory:write",
    "masters:inventory:delete",
    "masters:finance:write",
    "masters:finance:delete",
    "masters:accounts:write",
    "masters:warehouse:write",
    "masters:read",
    "masters:create",
    "masters:update",
    "masters:delete",
    "code_config:read",
    "code_config:update",
    "pr:read",
    "pr:create",
    "pr:update",
    "rfq:read",
    "rfq:create",
    "rfq:update",
    "po:read",
    "po:create",
    "po:update",
    "po:approve",
    "grn:read",
    "grn:create",
    "grn:update",
    "invoices:read",
    "invoices:create",
    "payments:read",
    "payments:create",
  ],
  purchase_manager: [
    "company:read",
    "code_config:read",
    "masters:inventory:write",
    "masters:inventory:delete",
    "masters:finance:write",
    "masters:warehouse:write",
    "masters:read",
    "masters:create",
    "masters:update",
    "pr:read",
    "pr:create",
    "pr:update",
    "rfq:read",
    "rfq:create",
    "rfq:update",
    "po:read",
    "po:create",
    "po:update",
    "po:approve",
  ],
  purchase_officer: [
    "company:read",
    "code_config:read",
    "masters:inventory:write",
    "masters:read",
    "pr:read",
    "pr:create",
    "pr:update",
    "rfq:read",
    "rfq:create",
    "rfq:update",
    "po:read",
    "po:create",
  ],
  store_keeper: [
    "company:read",
    "code_config:read",
    "masters:read",
    "masters:warehouse:write",
    "po:read",
    "grn:read",
    "grn:create",
    "grn:update",
  ],
  accounts: [
    "company:read",
    "code_config:read",
    "masters:read",
    "accounting:update",
    "masters:finance:write",
    "masters:finance:delete",
    "masters:accounts:write",
    "po:read",
    "grn:read",
    "invoices:read",
    "invoices:create",
    "payments:read",
    "payments:create",
  ],
  viewer: [
    "company:read",
    "code_config:read",
    "masters:read",
    "pr:read",
    "rfq:read",
    "po:read",
    "grn:read",
    "invoices:read",
    "payments:read",
  ],
};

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
