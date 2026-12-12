import { describe, expect, test } from "bun:test";
import {
  afterCommit,
  deferUntilSettled,
  withAfterCommit,
} from "./after-commit";

describe("after commit", () => {
  test("runs commit callbacks after transaction completes", async () => {
    const events: string[] = [];
    await withAfterCommit(async () => {
      events.push("transaction");
      afterCommit(() => events.push("commit"));
      deferUntilSettled(() => events.push("settled"));
    });
    expect(events).toEqual(["transaction", "commit", "settled"]);
  });

  test("drops commit callbacks on rollback but settles cleanup", async () => {
    const events: string[] = [];
    await expect(
      withAfterCommit(async () => {
        afterCommit(() => events.push("commit"));
        deferUntilSettled(() => events.push("settled"));
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");
    expect(events).toEqual(["settled"]);
  });
});
