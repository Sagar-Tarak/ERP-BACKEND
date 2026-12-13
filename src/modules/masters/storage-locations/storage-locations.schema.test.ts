import { describe, expect, test } from "bun:test";
import { createStorageLocationSchema } from "./storage-locations.schema";
describe("storage location input", () => {
  const base = {
    code: "rack-a",
    name: "Rack A",
    warehouseId: "warehouse",
    locationType: "storage",
  };
  test("normalizes code", () => {
    expect(createStorageLocationSchema.parse(base).code).toBe("RACK-A");
  });
  test("requires a warehouse and known location type", () => {
    expect(
      createStorageLocationSchema.safeParse({ ...base, warehouseId: "" })
        .success,
    ).toBe(false);
    expect(
      createStorageLocationSchema.safeParse({
        ...base,
        locationType: "unknown",
      }).success,
    ).toBe(false);
  });
});
