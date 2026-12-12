import { expect, test } from "bun:test";
import { optionalPagination } from "./pagination";

test("pagination stays opt-in and bounds the requested page", () => {
  expect(optionalPagination({})).toEqual({});
  expect(optionalPagination({ page: "3", limit: "10" })).toEqual({
    skip: 20,
    take: 10,
  });
  expect(optionalPagination({ page: "2", limit: "999" })).toEqual({
    skip: 100,
    take: 100,
  });
});
