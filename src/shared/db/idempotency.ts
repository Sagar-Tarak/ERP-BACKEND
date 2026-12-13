import crypto from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../http/errors";

export interface IdempotencyRequest {
  companyId: string;
  purpose: string;
  key: string;
  createdBy?: string | null;
  payload: unknown;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value instanceof Date) {
    return JSON.stringify(value.toISOString());
  }
  if (
    typeof (value as { toJSON?: () => unknown }).toJSON === "function" &&
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return JSON.stringify((value as { toJSON: () => unknown }).toJSON());
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(",")}}`;
}

export function hashRequestPayload(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(stableStringify(payload))
    .digest("hex");
}

/**
 * Guarantees at-most-once execution for financial/stock posting commands inside a transaction.
 */
export async function withIdempotency<T extends Prisma.InputJsonValue>(
  tx: Prisma.TransactionClient,
  request: IdempotencyRequest,
  handler: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const purpose = request.purpose.trim();
  const key = request.key.trim();
  if (
    !request.companyId ||
    !purpose ||
    purpose.length > 100 ||
    !key ||
    key.length > 200
  ) {
    throw AppError.badRequest("Invalid idempotency scope or key");
  }

  const requestHash = hashRequestPayload(request.payload);
  const lockKey = JSON.stringify([
    "idempotency",
    request.companyId,
    purpose,
    key,
  ]);

  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;

  const existing = await tx.idempotencyKeys.findUnique({
    where: {
      companyId_purpose_key: {
        companyId: request.companyId,
        purpose,
        key,
      },
    },
    select: { requestHash: true, result: true },
  });

  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw AppError.conflict(
        "Idempotency key was already used with a different payload",
      );
    }
    return existing.result as T;
  }

  const result = await handler(tx);

  await tx.idempotencyKeys.create({
    data: {
      id: crypto.randomUUID(),
      companyId: request.companyId,
      purpose,
      key,
      requestHash,
      result,
      createdBy: request.createdBy ?? null,
    },
  });

  return result;
}
