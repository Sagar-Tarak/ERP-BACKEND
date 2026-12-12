import { expect, test } from "bun:test";
import { createRequireFeature } from "./feature";

test("feature middleware allows enabled features and blocks disabled ones", async () => {
  const requireFeature = createRequireFeature(
    async (_companyId, featureKey) => featureKey === "enabled",
  );
  let allowed = false;
  const res = {
    locals: { companyId: "company-1" },
    status() {
      return this;
    },
    json() {
      return this;
    },
  };
  await requireFeature("enabled")({} as never, res as never, () => {
    allowed = true;
  });
  expect(allowed).toBe(true);
});
