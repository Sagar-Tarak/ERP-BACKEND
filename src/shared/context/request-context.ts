import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import type { RequestHandler } from "express";
import type { CompanyRole } from "../../middleware/auth";

export interface RequestContext {
  requestId: string;
  userId?: string;
  companyId?: string;
  companyRole?: CompanyRole;
  timezone: string;
  ipAddress?: string;
  userAgent?: string;
}

const DEFAULT_TIMEZONE = "Asia/Kolkata";
const storage = new AsyncLocalStorage<RequestContext>();

export const requestContextMiddleware: RequestHandler = (req, _res, next) => {
  const requestId =
    typeof req.headers["x-request-id"] === "string"
      ? req.headers["x-request-id"]
      : crypto.randomUUID();
  storage.run(
    {
      requestId,
      timezone: DEFAULT_TIMEZONE,
      ipAddress: req.ip,
      userAgent:
        typeof req.headers["user-agent"] === "string"
          ? req.headers["user-agent"]
          : undefined,
    },
    next,
  );
};

export function getRequestContext(): RequestContext {
  return (
    storage.getStore() ?? {
      requestId: "outside-request",
      timezone: DEFAULT_TIMEZONE,
    }
  );
}

export function getCurrentRequestTimezone(): string {
  return getRequestContext().timezone;
}

export function setRequestContextValues(
  patch: Partial<Omit<RequestContext, "requestId">>,
): void {
  const context = storage.getStore();
  if (context) Object.assign(context, patch);
}
