import { expect, test } from "bun:test";
import { assertGrantWithinAuthority } from "./role-grants";

test("role editor cannot add permissions outside their effective authority", () => {
  const can = (permission: string) => permission === "pr:read";
  expect(() => assertGrantWithinAuthority([], ["pr:read"], can)).not.toThrow();
  expect(() => assertGrantWithinAuthority([], ["pr:approve"], can)).toThrow(
    "beyond your authority",
  );
  expect(() =>
    assertGrantWithinAuthority(["pr:approve"], ["pr:approve"], can),
  ).not.toThrow();
});
