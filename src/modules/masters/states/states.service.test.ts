import { describe, expect, test } from "bun:test";
import { createState } from "./states.service";

describe("states service", () => {
  test("rejects duplicate state code in the same company", async () => {
    const mockExecutor = {
      states: {
        findFirst: async () => ({ id: "st-1" }),
      },
    };

    await expect(
      createState(
        "cmp-1",
        { code: "GJ", name: "Gujarat", country: "IN", isActive: true },
        mockExecutor as never,
      ),
    ).rejects.toThrow("State code already exists");
  });
});
