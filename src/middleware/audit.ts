import type { Request, RequestHandler } from "express";
import { logger } from "../lib/logger";
import { recordAuditLog } from "../modules/platform/platform.service";

/** Record successful company and master writes using one route hook. */
export function auditMutations(
  tableName: string | ((req: Request) => string),
): RequestHandler {
  return (req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      next();
      return;
    }

    let responseId: string | undefined;
    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (body && typeof body === "object" && "data" in body) {
        const data = body.data;
        if (
          data &&
          typeof data === "object" &&
          "id" in data &&
          typeof data.id === "string"
        ) {
          responseId = data.id;
        }
      }
      return originalJson(body);
    }) as typeof res.json;

    res.once("finish", () => {
      if (res.statusCode >= 400) return;
      const resolvedTableName =
        typeof tableName === "string" ? tableName : tableName(req);
      const action =
        req.method === "POST"
          ? "create"
          : req.method === "DELETE"
            ? "delete"
            : "update";
      void recordAuditLog({
        companyId: res.locals.companyId ?? null,
        userId: res.locals.user?.id ?? null,
        action,
        tableName: resolvedTableName,
        recordId:
          responseId ??
          String(
            req.params.id ??
              req.params.contactId ??
              req.params.addressId ??
              req.params.itemId ??
              res.locals.companyId ??
              "unknown",
          ),
        newValues: { method: req.method, path: req.route?.path ?? req.path },
      }).catch((error: unknown) =>
        logger.error(
          { error, tableName: resolvedTableName },
          "Audit log write failed",
        ),
      );
    });
    next();
  };
}
