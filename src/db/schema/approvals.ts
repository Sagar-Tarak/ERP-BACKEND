/**
 * approvals.ts — Flexible multi-step approval workflow engine
 *
 * Design:
 *   ApprovalTemplate  → reusable named workflow (e.g. "PO > 1L")
 *     └─ ApprovalTemplateStep (ordered steps)
 *           └─ ApprovalStepApprover (user or role per step)
 *   ApprovalRule      → condition that picks a template automatically
 *   ApprovalInstance  → live instance created when a document is submitted
 *     └─ ApprovalInstanceStep (state per step)
 *           └─ ApprovalAction (each approve / reject / delegate event)
 */

import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { companies } from "./tenants";
import { users } from "./auth";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const approvalDocTypeEnum = pgEnum("approval_doc_type", [
  "PR",
  "RFQ",
  "PO",
  "GRN",
  "INV",
  "RET",
]);

export const approverTypeEnum = pgEnum("approver_type", ["user", "role"]);

export const approvalInstanceStatusEnum = pgEnum("approval_instance_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

export const approvalStepStatusEnum = pgEnum("approval_step_status", [
  "pending",
  "in_progress",
  "approved",
  "rejected",
  "skipped",
]);

export const approvalActionTypeEnum = pgEnum("approval_action_type", [
  "approve",
  "reject",
  "delegate",
  "comment",
  "escalate",
]);

// ─── Templates (reusable workflow definitions) ───────────────────────────────

export const approvalTemplates = pgTable(
  "approval_templates",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),               // 'PO Approval above 1 Lakh'
    documentType: approvalDocTypeEnum("document_type").notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("approval_templates_company_idx").on(t.companyId),
    companyTypeIdx: index("approval_templates_company_type_idx").on(
      t.companyId,
      t.documentType
    ),
  })
);

// Ordered steps within a template
export const approvalTemplateSteps = pgTable(
  "approval_template_steps",
  {
    id: text("id").primaryKey(),
    templateId: text("template_id")
      .notNull()
      .references(() => approvalTemplates.id, { onDelete: "cascade" }),
    stepNumber: integer("step_number").notNull(),   // 1, 2, 3 …
    name: text("name").notNull(),                   // 'Manager Approval'
    // Approval logic
    requireAll: boolean("require_all").notNull().default(false),
    // requireAll = true  → ALL assigned approvers must approve
    // requireAll = false → ANY one approver is sufficient
    // Timeout / escalation
    timeoutHours: integer("timeout_hours"),
    escalateTo: text("escalate_to").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    templateIdx: index("approval_steps_template_idx").on(t.templateId),
    templateStepUniq: uniqueIndex("approval_steps_template_num_uniq").on(
      t.templateId,
      t.stepNumber
    ),
  })
);

// Who approves each step — can be a specific user or anyone with a given role
export const approvalStepApprovers = pgTable(
  "approval_step_approvers",
  {
    id: text("id").primaryKey(),
    stepId: text("step_id")
      .notNull()
      .references(() => approvalTemplateSteps.id, { onDelete: "cascade" }),
    approverType: approverTypeEnum("approver_type").notNull(),
    userId: text("user_id").references(() => users.id), // when approverType = 'user'
    role: text("role"),                                  // when approverType = 'role'
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    stepIdx: index("approval_step_approvers_step_idx").on(t.stepId),
  })
);

// ─── Rules (auto-select template based on conditions) ────────────────────────
// Rules are evaluated in priority order; first match wins.
// Example: documentType=PO, field=total_amount, operator=gt, value=100000
//   → apply template 'PO Approval above 1 Lakh'

export const approvalRules = pgTable(
  "approval_rules",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    documentType: approvalDocTypeEnum("document_type").notNull(),
    templateId: text("template_id")
      .notNull()
      .references(() => approvalTemplates.id),
    // Condition (single condition per rule; combine rules for AND/OR logic)
    conditionField: text("condition_field"),     // 'total_amount', 'department'
    conditionOperator: text("condition_operator"), // 'gt','lt','eq','gte','lte','contains'
    conditionValue: text("condition_value"),     // '100000', 'IT'
    priority: integer("priority").notNull().default(0), // lower = evaluated first
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyTypeIdx: index("approval_rules_company_type_idx").on(
      t.companyId,
      t.documentType
    ),
    priorityIdx: index("approval_rules_priority_idx").on(
      t.companyId,
      t.documentType,
      t.priority
    ),
  })
);

// ─── Instances (a live approval for a specific document) ─────────────────────

export const approvalInstances = pgTable(
  "approval_instances",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    templateId: text("template_id")
      .notNull()
      .references(() => approvalTemplates.id),
    documentType: approvalDocTypeEnum("document_type").notNull(),
    documentId: text("document_id").notNull(),   // FK to PR / PO / Invoice etc.
    documentNumber: text("document_number").notNull(), // e.g. PO-2024-25-00001
    status: approvalInstanceStatusEnum("status").notNull().default("pending"),
    currentStep: integer("current_step").notNull().default(1),
    totalSteps: integer("total_steps").notNull().default(1),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => users.id),
    submittedAt: timestamp("submitted_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("approval_instances_company_idx").on(t.companyId),
    documentIdx: index("approval_instances_document_idx").on(
      t.documentType,
      t.documentId
    ),
    statusIdx: index("approval_instances_status_idx").on(
      t.companyId,
      t.status
    ),
  })
);

// State of each step within a live instance
export const approvalInstanceSteps = pgTable(
  "approval_instance_steps",
  {
    id: text("id").primaryKey(),
    instanceId: text("instance_id")
      .notNull()
      .references(() => approvalInstances.id, { onDelete: "cascade" }),
    templateStepId: text("template_step_id")
      .notNull()
      .references(() => approvalTemplateSteps.id),
    stepNumber: integer("step_number").notNull(),
    status: approvalStepStatusEnum("status").notNull().default("pending"),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    dueAt: timestamp("due_at"),                 // startedAt + timeoutHours
    escalatedAt: timestamp("escalated_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    instanceIdx: index("approval_instance_steps_instance_idx").on(t.instanceId),
    instanceStepUniq: uniqueIndex("approval_instance_steps_uniq").on(
      t.instanceId,
      t.stepNumber
    ),
  })
);

// Individual actions taken by approvers
export const approvalActions = pgTable(
  "approval_actions",
  {
    id: text("id").primaryKey(),
    instanceId: text("instance_id")
      .notNull()
      .references(() => approvalInstances.id, { onDelete: "cascade" }),
    instanceStepId: text("instance_step_id")
      .notNull()
      .references(() => approvalInstanceSteps.id, { onDelete: "cascade" }),
    actionType: approvalActionTypeEnum("action_type").notNull(),
    actedBy: text("acted_by")
      .notNull()
      .references(() => users.id),
    delegatedTo: text("delegated_to").references(() => users.id),
    comment: text("comment"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    instanceIdx: index("approval_actions_instance_idx").on(t.instanceId),
    instanceStepIdx: index("approval_actions_step_idx").on(t.instanceStepId),
    actedByIdx: index("approval_actions_acted_by_idx").on(t.actedBy),
  })
);
