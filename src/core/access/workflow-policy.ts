import { z } from "zod";

export const workflowPolicySchema = z
  .object({
    prApprovalRequired: z.boolean().default(true),
    prSanctionRequired: z.boolean().default(false),
    allowDirectPo: z.boolean().default(true),
    poRequiresRfq: z.boolean().default(false),
    poApprovalRequired: z.boolean().default(true),
    grnRequiresMaterialIn: z.boolean().default(false),
    grnRequiresQc: z.boolean().default(false),
    grnRequiresInspection: z.boolean().default(false),
    invoiceMatchMode: z
      .enum(["none", "two_way_po", "three_way_po_grn"])
      .default("three_way_po_grn"),
  })
  .strict();

export type WorkflowPolicy = z.infer<typeof workflowPolicySchema>;

export function workflowPolicyIssues(
  policy: WorkflowPolicy,
  enabledModules: readonly string[],
) {
  const enabled = new Set(enabledModules);
  const issues: string[] = [];
  const required: [boolean, string, string][] = [
    [policy.poRequiresRfq, "procurement.rfq", "PO requires RFQ"],
    [
      policy.grnRequiresMaterialIn,
      "procurement.material_in",
      "GRN requires material in",
    ],
    [policy.grnRequiresQc, "procurement.qc", "GRN requires QC"],
    [
      policy.grnRequiresInspection,
      "procurement.inspection",
      "GRN requires inspection",
    ],
    [policy.prSanctionRequired, "procurement.pr", "PR sanction"],
  ];
  for (const [requiredByPolicy, module, label] of required) {
    if (requiredByPolicy && !enabled.has(module))
      issues.push(`${label} requires ${module}`);
  }
  if (
    !policy.allowDirectPo &&
    !enabled.has("procurement.pr") &&
    !enabled.has("procurement.rfq")
  ) {
    issues.push(
      "Disabling direct PO requires procurement.pr or procurement.rfq",
    );
  }
  return issues;
}

const baseModules = [
  "company",
  "masters",
  "finance",
  "procurement.po",
  "procurement.grn",
  "finance.invoices",
  "finance.payments",
];
export const WORKFLOW_PRESETS = {
  BASIC: {
    enabledModules: baseModules,
    workflowPolicy: workflowPolicySchema.parse({
      prApprovalRequired: false,
      poApprovalRequired: false,
    }),
  },
  STANDARD: {
    enabledModules: [...baseModules, "procurement.pr"],
    workflowPolicy: workflowPolicySchema.parse({ allowDirectPo: false }),
  },
  FULL_ENTERPRISE: {
    enabledModules: [
      ...baseModules,
      "procurement.pr",
      "procurement.rfq",
      "procurement.material_in",
      "procurement.qc",
      "procurement.inspection",
    ],
    workflowPolicy: workflowPolicySchema.parse({
      prSanctionRequired: true,
      allowDirectPo: false,
      poRequiresRfq: true,
      grnRequiresMaterialIn: true,
      grnRequiresQc: true,
      grnRequiresInspection: true,
    }),
  },
} satisfies Record<
  string,
  { enabledModules: string[]; workflowPolicy: WorkflowPolicy }
>;
