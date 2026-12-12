import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { prisma } from "./db/prisma";
import { auth } from "./lib/auth";
import { httpLogger } from "./lib/logger";
import { isSuperAdminEmail } from "./middleware/auth";
import { ROLE_PERMISSIONS } from "./config/permissions";
import { errorHandler } from "./shared/http/errors";
import { fail } from "./shared/http/response";
import { requestContextMiddleware } from "./shared/context/request-context";
import apiRouter from "./routes/api.routes";

const app = express();
app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);

app.use(httpLogger);
app.use(requestContextMiddleware);

// Mount better-auth — must come BEFORE express.json() so the
// raw body is accessible for auth routes (/api/auth/*)
app.all(
  "/api/auth/*splat",
  rateLimit({
    windowMs: 60_000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      fail(res, 429, "Too many requests");
    },
  }),
  toNodeHandler(auth),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ok", db: "up" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
});

app.get("/api/me", async (req, res) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!session) {
    res.json(null);
    return;
  }
  const superAdmin = isSuperAdminEmail(session.user.email);

  const memberships = (
    await prisma.companyUsers.findMany({
      where: {
        userId: session.user.id,
        isActive: true,
        companies: { isActive: true },
      },
      select: {
        role: true,
        companies: {
          select: {
            id: true,
            name: true,
            slug: true,
            defaultCurrency: true,
            fiscalYearStart: true,
          },
        },
      },
    })
  ).map(({ role, companies: company }) => ({
    id: company.id,
    name: company.name,
    slug: company.slug,
    role,
    defaultCurrency: company.defaultCurrency,
    fiscalYearStart: company.fiscalYearStart,
  }));

  const activeHeader = req.headers["x-company-id"];
  const requestedCompanyId =
    typeof activeHeader === "string" && activeHeader.trim()
      ? activeHeader.trim()
      : null;
  const activeMembership =
    memberships.find((m) => m.id === requestedCompanyId) ??
    memberships[0] ??
    null;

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

app.use("/api", apiRouter);

app.get("/", (_req, res) => {
  res.json({
    message: "Purchase API is running",
  });
});

app.use((_req, res) => {
  fail(res, 404, "Route not found");
});

app.use(errorHandler);

export default app;
