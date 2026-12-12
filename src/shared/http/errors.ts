import type { NextFunction, Request, Response } from "express";
import { logger } from "../../lib/logger";
import { env } from "../../config/env";
import { fail } from "./response";

export class AppError extends Error {
  readonly status: number;
  readonly details?: unknown;
  readonly data?: Record<string, unknown>;

  constructor(
    status: number,
    message: string,
    details?: unknown,
    data?: Record<string, unknown>,
  ) {
    super(message);
    this.status = status;
    this.details = details;
    this.data = data;
    this.name = "AppError";
    Error.captureStackTrace?.(this, this.constructor);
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

export function formatPrismaError(
  err: unknown,
): { status: number; message: string; data?: Record<string, unknown> } | null {
  if (!err || typeof err !== "object" || !("code" in err)) return null;
  const error = err as { code?: string; meta?: Record<string, unknown> };
  const field =
    typeof error.meta?.field_name === "string"
      ? error.meta.field_name
      : undefined;
  const target = Array.isArray(error.meta?.target)
    ? error.meta.target.join(", ")
    : String(error.meta?.target ?? "field");
  const table: Record<string, [number, string]> = {
    P2001: [404, "The requested record could not be found"],
    P2014: [409, "Operation violates a relation constraint"],
    P2015: [404, "A related record could not be found"],
    P2018: [404, "A required related record could not be found"],
    P2024: [503, "Database connection timed out; please try again"],
    P2025: [404, "Record not found"],
  };
  if (error.code === "P2002")
    return {
      status: 409,
      message: `A record with ${target} already exists`,
      data: { fields: target.split(", ") },
    };
  if (error.code === "P2003")
    return {
      status: 409,
      message: field
        ? `Referenced record does not exist for ${field}`
        : "Referenced record does not exist",
      data: field ? { field } : undefined,
    };
  if (error.code === "P2000")
    return {
      status: 400,
      message: `Value for ${target} is too long`,
      data: { field: target },
    };
  if (error.code === "P2011")
    return {
      status: 400,
      message: `Required field ${target} cannot be empty`,
      data: { field: target },
    };
  const mapped = error.code ? table[error.code] : undefined;
  return mapped ? { status: mapped[0], message: mapped[1] } : null;
}

/**
 * Global Express 5 error handler.
 * Express 5 automatically forwards rejected async route promises here.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    fail(res, err.status, err.message, err.details, err.data);
    return;
  }

  // Handle Prisma and PostgreSQL constraint errors.
  if (typeof err === "object" && err !== null && "code" in err) {
    const formatted = formatPrismaError(err);
    if (formatted) {
      fail(res, formatted.status, formatted.message, undefined, formatted.data);
      return;
    }
    const dbErr = err as {
      code?: string;
      detail?: string;
      meta?: { target?: unknown };
    };
    if (dbErr.code === "P2034") {
      fail(res, 409, "Concurrent update; retry the request");
      return;
    }
    if (dbErr.code === "P2002" || dbErr.code === "23505") {
      fail(
        res,
        409,
        "Record already exists",
        dbErr.meta?.target ?? dbErr.detail,
      );
      return;
    }
    if (dbErr.code === "P2003" || dbErr.code === "23503") {
      fail(
        res,
        400,
        "Referenced record does not exist",
        dbErr.meta?.target ?? dbErr.detail,
      );
      return;
    }
    if (dbErr.code === "P2025") {
      fail(res, 404, "Record not found");
      return;
    }
  }

  logger.error({ err }, "Unhandled error");
  const message =
    env.NODE_ENV === "production"
      ? "Internal server error"
      : err instanceof Error
        ? err.message
        : "Internal server error";

  fail(res, 500, message);
}
