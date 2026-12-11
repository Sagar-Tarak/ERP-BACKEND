import type { NextFunction, Request, Response } from "express";
import { logger } from "../../lib/logger";
import { fail } from "./response";

export class AppError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
    this.name = "AppError";
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, message, details);
  }

  static unauthorized(message = "Unauthorized") {
    return new AppError(401, message);
  }

  static forbidden(message = "Forbidden") {
    return new AppError(403, message);
  }

  static notFound(message = "Resource not found") {
    return new AppError(404, message);
  }

  static conflict(message: string) {
    return new AppError(409, message);
  }
}

/**
 * Global Express 5 error handler.
 * Express 5 automatically forwards rejected async route promises here.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    fail(res, err.status, err.message, err.details);
    return;
  }

  // Handle PostgreSQL constraint errors (pg driver)
  if (typeof err === "object" && err !== null && "code" in err) {
    const pgErr = err as { code?: string; detail?: string };
    if (pgErr.code === "23505") {
      fail(res, 409, "Record already exists", pgErr.detail);
      return;
    }
    if (pgErr.code === "23503") {
      fail(res, 400, "Referenced record does not exist", pgErr.detail);
      return;
    }
  }

  logger.error({ err }, "Unhandled error");
  const message =
    process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err instanceof Error
        ? err.message
        : "Internal server error";

  fail(res, 500, message);
}
