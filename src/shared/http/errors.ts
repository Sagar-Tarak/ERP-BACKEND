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

const STATIC_PRISMA_ERRORS: Record<string, [number, string]> = {
  P2001: [404, "The requested record could not be found"],
  P2014: [409, "Operation violates a relation constraint"],
  P2015: [404, "A related record could not be found"],
  P2018: [404, "A required related record could not be found"],
  P2024: [503, "Database connection timed out; please try again"],
  P2025: [404, "Record not found"],
  P2034: [409, "Concurrent update; retry the request"],
};

export function formatPrismaError(
  err: unknown,
): { status: number; message: string; data?: Record<string, unknown> } | null {
  if (!err || typeof err !== "object" || !("code" in err)) return null;

  const { code, meta } = err as {
    code?: string;
    meta?: Record<string, unknown>;
  };
  const field =
    typeof meta?.field_name === "string" ? meta.field_name : undefined;
  const target = Array.isArray(meta?.target)
    ? meta.target.join(", ")
    : String(meta?.target ?? "field");

  switch (code) {
    case "P2002":
    case "23505":
      return {
        status: 409,
        message: `A record with ${target} already exists`,
        data: { fields: target.split(", ") },
      };
    case "P2003":
    case "23503":
      return {
        status: 409,
        message: field
          ? `Referenced record does not exist for ${field}`
          : "Referenced record does not exist",
        data: field ? { field } : undefined,
      };
    case "P2000":
      return {
        status: 400,
        message: `Value for ${target} is too long`,
        data: { field: target },
      };
    case "P2011":
      return {
        status: 400,
        message: `Required field ${target} cannot be empty`,
        data: { field: target },
      };
    default: {
      const mapped = code ? STATIC_PRISMA_ERRORS[code] : undefined;
      return mapped ? { status: mapped[0], message: mapped[1] } : null;
    }
  }
}

/** Express 5 global error handler (receives rejected async route promises automatically). */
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

  const formatted = formatPrismaError(err);
  if (formatted) {
    fail(res, formatted.status, formatted.message, undefined, formatted.data);
    return;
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
