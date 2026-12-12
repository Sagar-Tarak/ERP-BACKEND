import { expect, test } from "bun:test";
import { formatPrismaError } from "./errors";

test("formats Prisma constraint errors into API contracts", () => {
  expect(
    formatPrismaError({
      code: "P2002",
      meta: { target: ["companyId", "code"] },
    }),
  ).toMatchObject({ status: 409, data: { fields: ["companyId", "code"] } });
  expect(formatPrismaError({ code: "P2024" })).toMatchObject({ status: 503 });
  expect(formatPrismaError({ code: "P2025" })).toMatchObject({ status: 404 });
});
