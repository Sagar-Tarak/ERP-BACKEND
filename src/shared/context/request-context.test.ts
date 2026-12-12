import { expect, test } from "bun:test";
import {
  getCurrentRequestTimezone,
  getRequestContext,
  requestContextMiddleware,
  setRequestContextValues,
} from "./request-context";

test("request context carries request identity and mutable auth values", () => {
  let observed = "";
  requestContextMiddleware(
    { headers: { "x-request-id": "req-1" } } as never,
    {} as never,
    () => {
      setRequestContextValues({ companyId: "company-1", timezone: "UTC" });
      observed = `${getRequestContext().requestId}:${getRequestContext().companyId}:${getCurrentRequestTimezone()}`;
    },
  );
  expect(observed).toBe("req-1:company-1:UTC");
});
