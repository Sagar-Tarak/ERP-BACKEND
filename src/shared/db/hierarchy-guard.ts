import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../http/errors";

export async function assertHierarchyParent(
  tx: Prisma.TransactionClient,
  model: "departments" | "branches",
  companyId: string,
  id: string | undefined,
  parentId: string | null | undefined,
) {
  if (!parentId) return;
  await tx.$queryRaw`SELECT id FROM companies WHERE id = ${companyId} FOR UPDATE`;
  const seen = new Set<string>();
  let current: string | null = parentId;
  while (current) {
    if (current === id || seen.has(current))
      throw AppError.badRequest("Parent would create a cycle");
    seen.add(current);
    const args: {
      where: { id: string; companyId: string; deletedAt: null };
      select: { parentId: true };
    } = {
      where: { id: current, companyId, deletedAt: null },
      select: { parentId: true },
    } as const;
    const record: { parentId: string | null } | null =
      model === "departments"
        ? await tx.departments.findFirst(args)
        : await tx.branches.findFirst(args);
    if (!record) throw AppError.notFound("Parent not found");
    current = record.parentId;
  }
}
