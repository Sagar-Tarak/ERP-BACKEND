import type { Request, Response, NextFunction } from "express";
import { and, eq } from "drizzle-orm";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { db } from "../db";
import { companies, companyUsers } from "../db/schema/tenants";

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
  next: NextFunction
) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  res.locals.user = session.user;
  res.locals.session = session.session;
  next();
}

/**
 * Verifies `x-company-id` header (or `companyId` query) and confirms the
 * authenticated user is an active member of that company.
 */
export async function requireCompany(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const user = res.locals.user as { id: string } | undefined;
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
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
    res.status(400).json({ error: "Missing x-company-id header" });
    return;
  }

  const [membership] = await db
    .select({
      role: companyUsers.role,
      isActive: companyUsers.isActive,
      companyActive: companies.isActive,
    })
    .from(companyUsers)
    .innerJoin(companies, eq(companies.id, companyUsers.companyId))
    .where(
      and(
        eq(companyUsers.companyId, companyId),
        eq(companyUsers.userId, user.id)
      )
    )
    .limit(1);

  if (!membership || !membership.isActive || !membership.companyActive) {
    res.status(403).json({ error: "Forbidden: no active access to this company" });
    return;
  }

  res.locals.companyId = companyId;
  res.locals.companyRole = membership.role as CompanyRole;
  next();
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const list = (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/**
 * Super-admin guard — must be used after `requireAuth`.
 */
export function requireSuperAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  const user = res.locals.user as { email?: string } | undefined;
  if (!user || !isSuperAdminEmail(user.email)) {
    res.status(403).json({ error: "Forbidden: super admin access required" });
    return;
  }
  next();
}

/**
 * Role guard — must be used after `requireCompany`.
 */
export function requireRole(...allowedRoles: CompanyRole[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const role = res.locals.companyRole as CompanyRole | undefined;
    if (!role || !allowedRoles.includes(role)) {
      res.status(403).json({ error: "Forbidden: insufficient role permissions" });
      return;
    }
    next();
  };
}
