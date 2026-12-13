import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env";
import { toNodeHandler } from "better-auth/node";
import { prisma } from "./db/prisma";
import { auth } from "./lib/auth";
import { httpLogger } from "./lib/logger";
import { requireAuth, requestAuthority } from "./middleware/auth";
import { buildUserNavigation } from "./config/navigation";
import { errorHandler } from "./shared/http/errors";
import { fail } from "./shared/http/response";
import { requestContextMiddleware } from "./shared/context/request-context";
import apiRouter from "./routes/api.routes";
import { workflowPolicySchema } from "./core/access/workflow-policy";

const app = express();
app.disable("etag");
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

app.get("/api/me", requireAuth, async (_req, res) => {
  const { authority, member, memberships, contextError } =
    await requestAuthority(res);
  res.json({
    session: res.locals.session,
    user: {
      ...res.locals.user,
      isSuperAdmin: authority.isSuperAdmin,
      roles: authority.isSuperAdmin
        ? ["SUPER_ADMIN"]
        : member
          ? [member.role]
          : ["USER"],
      permissions: authority.permissions,
      companyId: member?.companyId ?? null,
      authorityRevision: member?.companies.authorityRevision ?? 0,
      workflowPolicy: workflowPolicySchema.parse(
        member?.companies.workflowConfig ?? {},
      ),
      contextError: authority.isSuperAdmin ? null : contextError,
      companies: memberships.map((m) => ({
        id: m.companyId,
        name: m.companies.name,
        slug: m.companies.slug,
        role: m.role,
        defaultCurrency: m.companies.defaultCurrency,
        fiscalYearStart: m.companies.fiscalYearStart,
      })),
    },
    navigation: buildUserNavigation(
      authority.permissions,
      authority.isSuperAdmin,
    ),
  });
});
app.get("/api/navigation/me", requireAuth, async (_req, res) => {
  const { authority } = await requestAuthority(res);
  res.json({
    data: {
      navigation: buildUserNavigation(
        authority.permissions,
        authority.isSuperAdmin,
      ),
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
