import { describe, expect, test } from "bun:test";
import { createDepartment, updateDepartment } from "./departments.service";

describe("departments uniqueness", () => {
  test("createDepartment rejects duplicate department name in the same company", async () => {
    const mockExecutor = {
      departments: {
        findFirst: async () => ({ id: "dept-1" }),
      },
    };

    await expect(
      createDepartment(
        "cmp-1",
        { name: "Procurement", isActive: true },
        mockExecutor as never,
      ),
    ).rejects.toThrow("Department name already exists");
  });

  test("updateDepartment rejects renaming to an existing department name", async () => {
    let calls = 0;
    const mockExecutor = {
      departments: {
        findFirst: async () => {
          calls++;
          return { id: calls === 1 ? "dept-2" : "dept-other" };
        },
      },
    };

    await expect(
      updateDepartment(
        "cmp-1",
        "dept-2",
        { name: "Procurement" },
        mockExecutor as never,
      ),
    ).rejects.toThrow("Department name already exists");
    expect(calls).toBe(2);
  });
});
