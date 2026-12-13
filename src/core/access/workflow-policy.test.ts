import { describe, expect, test } from "bun:test";
import {
  WORKFLOW_PRESETS,
  workflowPolicyIssues,
  workflowPolicySchema,
} from "./workflow-policy";

describe("workflow policy", () => {
  test("uses safe defaults and rejects unknown fields", () => {
    const policy = workflowPolicySchema.parse({});
    expect(policy.prApprovalRequired).toBe(true);
    expect(policy.invoiceMatchMode).toBe("three_way_po_grn");
    expect(workflowPolicySchema.safeParse({ unknown: true }).success).toBe(
      false,
    );
  });

  test("rejects rules whose required modules are disabled", () => {
    const policy = workflowPolicySchema.parse({
      grnRequiresQc: true,
      poRequiresRfq: true,
      allowDirectPo: false,
    });
    expect(workflowPolicyIssues(policy, [])).toEqual([
      "PO requires RFQ requires procurement.rfq",
      "GRN requires QC requires procurement.qc",
      "Disabling direct PO requires procurement.pr or procurement.rfq",
    ]);
  });

  test("each preset has consistent modules and rules", () => {
    for (const preset of Object.values(WORKFLOW_PRESETS)) {
      expect(
        workflowPolicyIssues(preset.workflowPolicy, preset.enabledModules),
      ).toEqual([]);
    }
  });
});
