import { describe, expect, test } from "bun:test";
import { RESOURCE_REGISTRY } from "./resource-registry";

describe("resource registry", () => {
  test("registers all masters and the tax rates endpoint", () => {
    expect(Object.keys(RESOURCE_REGISTRY)).toHaveLength(19);
    expect(RESOURCE_REGISTRY.taxes.endpoint).toBe("/masters/taxes/rates");
    expect(RESOURCE_REGISTRY.budgets.noDelete).toBe(true);
  });
  test("lookup fields use lookup endpoints", () => {
    for (const resource of Object.values(RESOURCE_REGISTRY))
      for (const field of resource.fields)
        if (field.lookupEndpoint)
          expect(field.lookupEndpoint.endsWith("/lookup")).toBe(true);
  });
});
