import { describe, expect, test } from "bun:test";
import { capabilityFrom, defineLifecycle } from "./lifecycle";

const lifecycle = defineLifecycle({
  entity: "order",
  field: "status",
  actions: {
    approve: { from: ["draft"] as const, to: "approved" as const },
    cancel: { from: ["draft", "approved"] as const },
  },
});

describe("lifecycle", () => {
  test("shares transition rules with capabilities", () => {
    expect(lifecycle.fromStates("approve")).toEqual(["draft"]);
    expect(lifecycle.capability("approve", "draft").allowed).toBe(true);
    expect(lifecycle.capability("approve", "approved").allowed).toBe(false);
    expect(() => lifecycle.assert("approve", "approved")).toThrow(
      "Cannot approve this order",
    );
  });

  test("builds blockers from falsy conditions", () => {
    expect(capabilityFrom([false, "Needs approval"]).blockers).toEqual([
      { kind: "LIFECYCLE", reason: "Needs approval" },
    ]);
  });
});
