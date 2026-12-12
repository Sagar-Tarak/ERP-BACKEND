import { describe, expect, test } from "bun:test";
import { parseEnv } from "./env";

describe("environment config", () => {
  test("normalizes super admin emails and applies defaults", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/test",
      SUPER_ADMIN_EMAILS:
        " Admin@Example.com , admin@example.com, Ops@example.com ",
    });
    expect(config.PORT).toBe(3000);
    expect([...config.SUPER_ADMIN_EMAILS]).toEqual([
      "admin@example.com",
      "ops@example.com",
    ]);
  });

  test("rejects non-PostgreSQL URLs and invalid ports", () => {
    expect(() => parseEnv({ DATABASE_URL: "sqlite:///tmp/test.db" })).toThrow();
    expect(() =>
      parseEnv({ DATABASE_URL: "postgresql://localhost/test", PORT: "70000" }),
    ).toThrow();
  });
});
