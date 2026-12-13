import { describe, expect, test } from "bun:test";
import type { Prisma } from "../../generated/prisma/client";
import { hashRequestPayload, withIdempotency } from "./idempotency";

describe("idempotency command guard", () => {
  test("hashes equivalent payloads identically regardless of key order", () => {
    expect(hashRequestPayload({ a: 1, b: { x: 2, y: 3 } })).toBe(
      hashRequestPayload({ b: { y: 3, x: 2 }, a: 1 }),
    );
  });

  test("executes once, replays stored result, and rejects payload mismatch", async () => {
    const store = new Map<string, { requestHash: string; result: unknown }>();
    let runs = 0;

    const tx = {
      $queryRaw: async () => [],
      idempotencyKeys: {
        findUnique: async ({
          where,
        }: {
          where: {
            companyId_purpose_key: {
              companyId: string;
              purpose: string;
              key: string;
            };
          };
        }) => {
          const { companyId, purpose, key } = where.companyId_purpose_key;
          return store.get(`${companyId}:${purpose}:${key}`) ?? null;
        },
        create: async ({
          data,
        }: {
          data: {
            companyId: string;
            purpose: string;
            key: string;
            requestHash: string;
            result: unknown;
          };
        }) => {
          store.set(`${data.companyId}:${data.purpose}:${data.key}`, {
            requestHash: data.requestHash,
            result: data.result,
          });
          return data;
        },
      },
    } as unknown as Prisma.TransactionClient;

    const first = await withIdempotency(
      tx,
      {
        companyId: "cmp-1",
        purpose: "GRN_CONFIRM",
        key: "req-1",
        payload: { grnId: "grn-1", qty: "10" },
      },
      async () => {
        runs++;
        return { voucherId: "v-1" };
      },
    );
    expect(first).toEqual({ voucherId: "v-1" });
    expect(runs).toBe(1);

    const replay = await withIdempotency(
      tx,
      {
        companyId: "cmp-1",
        purpose: "GRN_CONFIRM",
        key: "req-1",
        payload: { qty: "10", grnId: "grn-1" },
      },
      async () => {
        runs++;
        return { voucherId: "v-2" };
      },
    );
    expect(replay).toEqual({ voucherId: "v-1" });
    expect(runs).toBe(1);

    await expect(
      withIdempotency(
        tx,
        {
          companyId: "cmp-1",
          purpose: "GRN_CONFIRM",
          key: "req-1",
          payload: { grnId: "grn-1", qty: "20" },
        },
        async () => ({ voucherId: "v-3" }),
      ),
    ).rejects.toThrow(
      "Idempotency key was already used with a different payload",
    );
  });
});
