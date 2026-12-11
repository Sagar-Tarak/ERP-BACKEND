/**
 * platform.ts — SaaS platform layer
 * Plans, subscriptions, feature flags, platform admins, audit logs.
 * NOT company-scoped — this is the operator level.
 */

import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  numeric,
} from "drizzle-orm/pg-core";
import { companies } from "./tenants";
import { users } from "./auth";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const planStatusEnum = pgEnum("plan_status", [
  "active",
  "inactive",
  "deprecated",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trial",
  "active",
  "past_due",
  "cancelled",
  "expired",
]);

export const featureCategoryEnum = pgEnum("feature_category", [
  "purchase",
  "finance",
  "admin",
]);

export const auditActionEnum = pgEnum("audit_action", [
  "create",
  "update",
  "delete",
  "login",
  "logout",
  "export",
  "approve",
  "reject",
]);

// ─── Plans ────────────────────────────────────────────────────────────────────

export const plans = pgTable(
  "plans",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),             // Free, Starter, Pro, Enterprise
    slug: text("slug").notNull().unique(),
    description: text("description"),
    monthlyPrice: numeric("monthly_price", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    yearlyPrice: numeric("yearly_price", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    status: planStatusEnum("status").notNull().default("active"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  }
);

// ─── Features (master list of all toggleable capabilities) ───────────────────

export const features = pgTable("features", {
  key: text("key").primaryKey(),            // 'rfq_enabled', 'multi_currency'
  name: text("name").notNull(),
  description: text("description"),
  category: featureCategoryEnum("category").notNull(), // 'purchase', 'finance', 'admin'
  defaultValue: boolean("default_value").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Which features each plan includes
export const planFeatures = pgTable(
  "plan_features",
  {
    id: text("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    featureKey: text("feature_key")
      .notNull()
      .references(() => features.key, { onDelete: "cascade" }),
    isEnabled: boolean("is_enabled").notNull().default(true),
    limitValue: integer("limit_value"),     // null = unlimited; 10 = max 10 items
    limitLabel: text("limit_label"),        // 'users', 'documents/month'
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    planFeatureUniq: uniqueIndex("plan_features_plan_feature_uniq").on(
      t.planId,
      t.featureKey
    ),
  })
);

// ─── Subscriptions ────────────────────────────────────────────────────────────

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .unique()
      .references(() => companies.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id),
    status: subscriptionStatusEnum("status").notNull().default("trial"),
    trialEndsAt: timestamp("trial_ends_at"),
    currentPeriodStart: timestamp("current_period_start")
      .notNull()
      .defaultNow(),
    currentPeriodEnd: timestamp("current_period_end").notNull(),
    cancelledAt: timestamp("cancelled_at"),
    paymentReference: text("payment_reference"), // Stripe / Razorpay subscription id
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  }
);

export const subscriptionHistory = pgTable(
  "subscription_history",
  {
    id: text("id").primaryKey(),
    subscriptionId: text("subscription_id")
      .notNull()
      .references(() => subscriptions.id, { onDelete: "cascade" }),
    fromPlanId: text("from_plan_id").references(() => plans.id),
    toPlanId: text("to_plan_id").references(() => plans.id),
    changedBy: text("changed_by").references(() => users.id),
    reason: text("reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    subscriptionIdx: index("sub_history_subscription_idx").on(t.subscriptionId),
  })
);

// ─── Per-company feature overrides (platform admin can bypass plan limits) ───

export const companyFeatureOverrides = pgTable(
  "company_feature_overrides",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    featureKey: text("feature_key")
      .notNull()
      .references(() => features.key, { onDelete: "cascade" }),
    isEnabled: boolean("is_enabled").notNull(),
    limitValue: integer("limit_value"),
    reason: text("reason"),
    expiresAt: timestamp("expires_at"),     // temporary overrides
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyFeatureUniq: uniqueIndex("company_feature_overrides_uniq").on(
      t.companyId,
      t.featureKey
    ),
    companyIdx: index("company_feature_overrides_company_idx").on(t.companyId),
  })
);

// ─── Platform admins (super-admins, not company-scoped) ───────────────────────

export const platformAdmins = pgTable("platform_admins", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Audit logs (platform-wide immutable event trail) ────────────────────────

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id"),          // null for platform-level events
    userId: text("user_id").references(() => users.id),
    action: auditActionEnum("action").notNull(),
    tableName: text("table_name").notNull(),
    recordId: text("record_id").notNull(),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    metadata: jsonb("metadata"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("audit_logs_company_idx").on(t.companyId),
    companyCreatedIdx: index("audit_logs_company_created_idx").on(
      t.companyId,
      t.createdAt
    ),
    tableRecordIdx: index("audit_logs_table_record_idx").on(
      t.tableName,
      t.recordId
    ),
    createdAtIdx: index("audit_logs_created_at_idx").on(t.createdAt),
    userIdx: index("audit_logs_user_idx").on(t.userId),
  })
);
