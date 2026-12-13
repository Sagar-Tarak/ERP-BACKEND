import { defineLifecycle } from "../../../shared/lifecycle/lifecycle";

export type PrStatus =
  "draft" | "submitted" | "approved" | "rejected" | "cancelled" | "converted";

export function submissionStatus(approvalRequired: boolean): PrStatus {
  return approvalRequired ? "submitted" : "approved";
}

export const prLifecycle = defineLifecycle<
  PrStatus,
  "EDIT" | "SUBMIT" | "APPROVE" | "REJECT" | "CANCEL"
>({
  entity: "Purchase Request",
  field: "status",
  actions: {
    EDIT: {
      from: ["draft", "rejected"],
      blocked: {
        submitted: "Cannot edit a Purchase Request that is pending approval.",
        approved: "Cannot edit an approved Purchase Request.",
        cancelled: "Cannot edit a cancelled Purchase Request.",
        converted: "Cannot edit a converted Purchase Request.",
      },
    },
    SUBMIT: {
      from: ["draft", "rejected"],
      to: "submitted",
      blocked: {
        submitted: "Purchase Request is already submitted.",
        approved: "Purchase Request is already approved.",
      },
    },
    APPROVE: {
      from: ["submitted"],
      to: "approved",
      blocked: {
        draft: "Submit the Purchase Request before approving.",
        approved: "Purchase Request is already approved.",
      },
    },
    REJECT: {
      from: ["submitted"],
      to: "rejected",
      blocked: {
        draft: "Only submitted Purchase Requests can be rejected.",
      },
    },
    CANCEL: {
      from: ["draft", "submitted", "rejected"],
      to: "cancelled",
      blocked: {
        approved: "Approved Purchase Requests cannot be cancelled here.",
        converted: "Converted Purchase Requests cannot be cancelled.",
        cancelled: "Purchase Request is already cancelled.",
      },
    },
  },
});

export function getPrCapabilities(
  status: PrStatus,
  permissions: readonly string[],
  sanctionRequired = false,
) {
  const has = (perm: string) =>
    permissions.includes("*") || permissions.includes(perm);
  const permBlock = (perm: string, label: string) =>
    has(perm)
      ? []
      : [
          {
            kind: "PERMISSION" as const,
            reason: `Missing ${label} permission.`,
          },
        ];

  return {
    edit: prLifecycle.capability(
      "EDIT",
      status,
      permBlock("pr:update", "pr:update"),
    ),
    submit: prLifecycle.capability("SUBMIT", status, [
      ...permBlock("pr:update", "pr:update"),
      ...(sanctionRequired
        ? [
            {
              kind: "LIFECYCLE" as const,
              reason: "PR sanction is required but is not available yet",
            },
          ]
        : []),
    ]),
    approve: prLifecycle.capability(
      "APPROVE",
      status,
      permBlock("pr:approve", "pr:approve"),
    ),
    reject: prLifecycle.capability(
      "REJECT",
      status,
      permBlock("pr:approve", "pr:approve"),
    ),
    cancel: prLifecycle.capability(
      "CANCEL",
      status,
      permBlock("pr:update", "pr:update"),
    ),
  };
}
