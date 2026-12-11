import express from "express";
import cors from "cors";
import { and, eq } from "drizzle-orm";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { db } from "./db";
import { companies, companyUsers } from "./db/schema/tenants";
import { auth } from "./lib/auth";
import { httpLogger } from "./lib/logger";
import { isSuperAdminEmail } from "./middleware/auth";
import { errorHandler } from "./shared/http/errors";
import companiesRouter from "./modules/companies/companies.routes";
import platformRouter from "./modules/platform/platform.routes";
import codeConfigurationsRouter from "./modules/code-configurations/code-configurations.routes";
import uomRouter from "./modules/masters/uom/uom.routes";
import taxesRouter from "./modules/masters/taxes/taxes.routes";
import warehousesRouter from "./modules/masters/warehouses/warehouses.routes";
import paymentTermsRouter from "./modules/masters/payment-terms/payment-terms.routes";
import departmentsRouter from "./modules/masters/departments/departments.routes";
import costCentersRouter from "./modules/masters/cost-centers/cost-centers.routes";
import budgetsRouter from "./modules/masters/budgets/budgets.routes";
import categoriesRouter from "./modules/masters/categories/categories.routes";
import itemsRouter from "./modules/masters/items/items.routes";
import suppliersRouter from "./modules/masters/suppliers/suppliers.routes";
import accountGroupsRouter from "./modules/masters/account-groups/account-groups.routes";
import ledgersRouter from "./modules/masters/ledgers/ledgers.routes";
import bankAccountsRouter from "./modules/masters/bank-accounts/bank-accounts.routes";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
  }),
);

app.use(httpLogger);

// Mount better-auth — must come BEFORE express.json() so the
// raw body is accessible for auth routes (/api/auth/*)
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: [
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
  store_keeper: ["masters:read", "po:read", "grn:read", "grn:create", "grn:update"],
  accounts: ["masters:read", "po:read", "grn:read", "invoices:read", "invoices:create", "payments:read", "payments:create"],
  viewer: ["masters:read", "pr:read", "rfq:read", "po:read", "grn:read", "invoices:read", "payments:read"],
};

app.get("/api/me", async (req, res) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!session) {
    res.json(null);
    return;
  }
  const superAdmin = isSuperAdminEmail(session.user.email);

  const memberships = await db
    .select({
      id: companies.id,
      name: companies.name,
      slug: companies.slug,
      role: companyUsers.role,
      defaultCurrency: companies.defaultCurrency,
      fiscalYearStart: companies.fiscalYearStart,
    })
    .from(companyUsers)
    .innerJoin(companies, eq(companies.id, companyUsers.companyId))
    .where(
      and(
        eq(companyUsers.userId, session.user.id),
        eq(companyUsers.isActive, true),
        eq(companies.isActive, true),
      ),
    );

  const activeHeader = req.headers["x-company-id"];
  const requestedCompanyId =
    typeof activeHeader === "string" && activeHeader.trim() ? activeHeader.trim() : null;
  const activeMembership =
    memberships.find((m) => m.id === requestedCompanyId) ?? memberships[0] ?? null;

  const roles = superAdmin
    ? ["SUPER_ADMIN"]
    : activeMembership
      ? [activeMembership.role]
      : ["USER"];

  const permissions = superAdmin
    ? ["*"]
    : activeMembership
      ? (ROLE_PERMISSIONS[activeMembership.role] ?? [])
      : [];

  res.json({
    session: session.session,
    user: {
      ...session.user,
      isSuperAdmin: superAdmin,
      roles,
      permissions,
      companies: memberships,
    },
  });
});

app.use("/api/companies", companiesRouter);
app.use("/api/platform", platformRouter);
app.use("/api/code-configurations", codeConfigurationsRouter);
app.use("/api/masters/uom", uomRouter);
app.use("/api/masters/taxes", taxesRouter);
app.use("/api/masters/warehouses", warehousesRouter);
app.use("/api/masters/payment-terms", paymentTermsRouter);
app.use("/api/masters/departments", departmentsRouter);
app.use("/api/masters/cost-centers", costCentersRouter);
app.use("/api/masters/budgets", budgetsRouter);
app.use("/api/masters/categories", categoriesRouter);
app.use("/api/masters/items", itemsRouter);
app.use("/api/masters/suppliers", suppliersRouter);
app.use("/api/masters/account-groups", accountGroupsRouter);
app.use("/api/masters/ledgers", ledgersRouter);
app.use("/api/masters/bank-accounts", bankAccountsRouter);

app.get("/", (_req, res) => {
  res.json({
    message: "Purchase API is running",
  });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.use(errorHandler);

export default app;
