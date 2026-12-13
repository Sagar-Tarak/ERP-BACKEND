import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import type { Prisma } from "../../../generated/prisma/client";
import { executeQuery } from "../../../shared/db/query-engine";
import { serializeRow } from "../../../shared/db/serialize";
import { assertBelongsToCompany } from "../../../shared/db/tenant-guard";
import { generateNextCode } from "../../../shared/engines/code-generator";
import { AppError } from "../../../shared/http/errors";
import { workflowPolicySchema } from "../../../core/access/workflow-policy";
import { calculatePrTotals } from "./purchase-requests.calculator";
import {
  getPrCapabilities,
  prLifecycle,
  submissionStatus,
  type PrStatus,
} from "./purchase-requests.lifecycle";
import { purchaseRequestsQueryConfig } from "./purchase-requests.query.config";
import type {
  CreatePurchaseRequestInput,
  PrItemInput,
  UpdatePurchaseRequestInput,
} from "./purchase-requests.schema";

const PR_INCLUDE = {
  departments: { select: { id: true, code: true, name: true } },
  costCenters: { select: { id: true, code: true, name: true } },
  usersPurchaseRequestsRequestedByTousers: {
    select: { id: true, name: true, email: true },
  },
  purchaseRequestItems: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      items: { select: { id: true, code: true, name: true } },
      unitsOfMeasure: { select: { id: true, name: true, abbreviation: true } },
    },
  },
} satisfies Prisma.purchaseRequestsInclude;

async function validatePrReferences(
  tx: Prisma.TransactionClient,
  companyId: string,
  data: {
    departmentId?: string | null;
    costCenterId?: string | null;
    items?: PrItemInput[];
  },
) {
  if (data.departmentId) {
    await assertBelongsToCompany(
      "departments",
      data.departmentId,
      companyId,
      "Department",
      tx,
    );
  }
  if (data.costCenterId) {
    await assertBelongsToCompany(
      "costCenters",
      data.costCenterId,
      companyId,
      "Cost center",
      tx,
    );
  }
  if (!data.items) return;

  const itemIds = [
    ...new Set(
      data.items.map((i) => i.itemId).filter((v): v is string => Boolean(v)),
    ),
  ];
  const uomIds = [
    ...new Set(
      data.items.map((i) => i.uomId).filter((v): v is string => Boolean(v)),
    ),
  ];
  for (const itemId of itemIds) {
    await assertBelongsToCompany("items", itemId, companyId, "Item", tx);
  }
  for (const uomId of uomIds) {
    await assertBelongsToCompany("unitsOfMeasure", uomId, companyId, "UOM", tx);
  }
}

function attachCapabilities<T extends { status: string }>(
  row: T,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  return {
    ...serializeRow(row),
    lifecycleCapabilities: getPrCapabilities(
      row.status as PrStatus,
      permissions,
      sanctionRequired,
    ),
  };
}

export async function listPurchaseRequests(
  companyId: string,
  query: Record<string, unknown>,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  const { rows, meta } = await executeQuery(
    purchaseRequestsQueryConfig,
    companyId,
    query,
    {
      include: {
        departments: { select: { id: true, code: true, name: true } },
        costCenters: { select: { id: true, code: true, name: true } },
        usersPurchaseRequestsRequestedByTousers: {
          select: { id: true, name: true },
        },
        _count: { select: { purchaseRequestItems: true } },
      },
    },
  );
  return {
    rows: rows.map((row) =>
      attachCapabilities(
        row as { status: string } & Record<string, unknown>,
        permissions,
        sanctionRequired,
      ),
    ),
    meta,
  };
}

export async function getPurchaseRequestById(
  companyId: string,
  id: string,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  const record = await prisma.purchaseRequests.findFirst({
    where: { id, companyId },
    include: PR_INCLUDE,
  });
  if (!record) throw AppError.notFound("Purchase Request");
  return attachCapabilities(record, permissions, sanctionRequired);
}

export async function createPurchaseRequest(
  companyId: string,
  userId: string,
  data: CreatePurchaseRequestInput,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  const created = await runInTransaction(async (tx) => {
    await validatePrReferences(tx, companyId, data);
    const prNumber = await generateNextCode(companyId, "PR", { executor: tx });
    const { items, estimatedAmount } = calculatePrTotals(data.items);
    const prId = crypto.randomUUID();

    return tx.purchaseRequests.create({
      data: {
        id: prId,
        companyId,
        prNumber,
        title: data.title,
        requestedBy: userId,
        updatedBy: userId,
        departmentId: data.departmentId ?? null,
        costCenterId: data.costCenterId ?? null,
        requiredDate: data.requiredDate ?? null,
        status: "draft",
        priority: data.priority,
        estimatedAmount,
        notes: data.notes ?? null,
        purchaseRequestItems: {
          create: items.map((item) => ({
            id: crypto.randomUUID(),
            itemId: item.itemId ?? null,
            description: item.description,
            quantity: item.quantityDecimal,
            uomId: item.uomId ?? null,
            estimatedUnitPrice: item.unitPriceDecimal,
            estimatedTotalPrice: item.lineTotalDecimal,
            requiredDate: item.requiredDate ?? null,
            notes: item.notes ?? null,
            sortOrder: item.sortOrder,
          })),
        },
      },
      include: PR_INCLUDE,
    });
  });

  return attachCapabilities(created, permissions, sanctionRequired);
}

export async function updatePurchaseRequest(
  companyId: string,
  id: string,
  userId: string,
  data: UpdatePurchaseRequestInput,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  const updated = await runInTransaction(async (tx) => {
    const existing = await tx.purchaseRequests.findFirst({
      where: { id, companyId },
    });
    if (!existing) throw AppError.notFound("Purchase Request");

    prLifecycle.assert("EDIT", existing.status as PrStatus);
    await validatePrReferences(tx, companyId, data);

    const calculated = data.items ? calculatePrTotals(data.items) : null;
    if (calculated) {
      await tx.purchaseRequestItems.deleteMany({ where: { prId: id } });
    }

    const res = await tx.purchaseRequests.updateMany({
      where: {
        id,
        companyId,
        status: { in: prLifecycle.fromStates("EDIT") },
      },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.departmentId !== undefined
          ? { departmentId: data.departmentId }
          : {}),
        ...(data.costCenterId !== undefined
          ? { costCenterId: data.costCenterId }
          : {}),
        ...(data.requiredDate !== undefined
          ? { requiredDate: data.requiredDate }
          : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(calculated ? { estimatedAmount: calculated.estimatedAmount } : {}),
        status: existing.status === "rejected" ? "draft" : existing.status,
        rejectionReason:
          existing.status === "rejected" ? null : existing.rejectionReason,
        updatedBy: userId,
        updatedAt: new Date(),
      },
    });
    if (res.count === 0) prLifecycle.conflict("EDIT");

    if (calculated) {
      await tx.purchaseRequestItems.createMany({
        data: calculated.items.map((item) => ({
          id: crypto.randomUUID(),
          prId: id,
          itemId: item.itemId ?? null,
          description: item.description,
          quantity: item.quantityDecimal,
          uomId: item.uomId ?? null,
          estimatedUnitPrice: item.unitPriceDecimal,
          estimatedTotalPrice: item.lineTotalDecimal,
          requiredDate: item.requiredDate ?? null,
          notes: item.notes ?? null,
          sortOrder: item.sortOrder,
        })),
      });
    }

    return tx.purchaseRequests.findFirstOrThrow({
      where: { id, companyId },
      include: PR_INCLUDE,
    });
  });

  return attachCapabilities(updated, permissions, sanctionRequired);
}

export async function transitionPurchaseRequest(
  companyId: string,
  id: string,
  userId: string,
  action: "SUBMIT" | "APPROVE" | "REJECT" | "CANCEL",
  permissions: readonly string[],
  reason?: string,
  sanctionRequired = false,
) {
  const updated = await runInTransaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM companies WHERE id = ${companyId} FOR UPDATE`;
    const company = await tx.companies.findUniqueOrThrow({
      where: { id: companyId },
      select: { workflowConfig: true },
    });
    const policy = workflowPolicySchema.parse(company.workflowConfig ?? {});
    if (action === "SUBMIT" && policy.prSanctionRequired) {
      throw AppError.conflict(
        "PR sanction is required but is not available yet",
      );
    }
    const nextStatus =
      action === "SUBMIT"
        ? submissionStatus(policy.prApprovalRequired)
        : prLifecycle.actions[action].to;
    if (!nextStatus)
      throw AppError.badRequest(`Invalid transition action: ${action}`);
    const existing = await tx.purchaseRequests.findFirst({
      where: { id, companyId },
    });
    if (!existing) throw AppError.notFound("Purchase Request");

    prLifecycle.assert(action, existing.status as PrStatus);

    const res = await tx.purchaseRequests.updateMany({
      where: {
        id,
        companyId,
        status: { in: prLifecycle.fromStates(action) },
      },
      data: {
        status: nextStatus,
        ...(action === "REJECT" ? { rejectionReason: reason ?? null } : {}),
        ...(action === "SUBMIT" || action === "APPROVE"
          ? { rejectionReason: null }
          : {}),
        updatedBy: userId,
        updatedAt: new Date(),
      },
    });
    if (res.count === 0) prLifecycle.conflict(action);

    return tx.purchaseRequests.findFirstOrThrow({
      where: { id, companyId },
      include: PR_INCLUDE,
    });
  });

  return attachCapabilities(updated, permissions, sanctionRequired);
}
