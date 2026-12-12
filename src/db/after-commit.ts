import { AsyncLocalStorage } from "node:async_hooks";
import { logger } from "../lib/logger";
import { prisma } from "./prisma";
import type { Prisma } from "../generated/prisma/client";

type Deferred = { run: () => unknown; rollbackSafe: boolean };
const scope = new AsyncLocalStorage<Deferred[]>();

async function runSafely(run: () => unknown) {
  try {
    await run();
  } catch (error) {
    logger.error({ error }, "Deferred transaction work failed");
  }
}

export async function withAfterCommit<T>(
  transaction: () => Promise<T>,
): Promise<T> {
  const deferred: Deferred[] = [];
  let committed = false;
  try {
    const result = await scope.run(deferred, transaction);
    committed = true;
    return result;
  } finally {
    await Promise.all(
      deferred
        .filter((item) => committed || item.rollbackSafe)
        .map((item) => runSafely(item.run)),
    );
  }
}

export function afterCommit(run: () => unknown): void {
  const deferred = scope.getStore();
  if (deferred) deferred.push({ run, rollbackSafe: false });
  else void runSafely(run);
}

export function deferUntilSettled(run: () => unknown): boolean {
  const deferred = scope.getStore();
  if (!deferred) {
    void runSafely(run);
    return false;
  }
  deferred.push({ run, rollbackSafe: true });
  return true;
}

export function runInTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: {
    isolationLevel?: Prisma.TransactionIsolationLevel;
    maxWait?: number;
    timeout?: number;
  },
): Promise<T> {
  return withAfterCommit(() => prisma.$transaction(fn, options));
}
