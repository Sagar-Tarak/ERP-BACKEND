/**
 * common.ts — Shared cross-cutting tables
 * Attachments (for PR/RFQ/PO/GRN/Invoice/Return) and User Notifications.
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
} from "drizzle-orm/pg-core";
import { companies } from "./tenants";
import { users } from "./auth";

export const attachmentEntityEnum = pgEnum("attachment_entity_type", [
  "PR",
  "RFQ",
  "QUOTATION",
  "PO",
  "GRN",
  "INV",
  "PAY",
  "RET",
  "SUPPLIER",
  "ITEM",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "approval_requested",
  "approval_approved",
  "approval_rejected",
  "po_sent",
  "grn_received",
  "invoice_overdue",
  "invitation_received",
  "system",
]);

export const attachments = pgTable(
  "attachments",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    entityType: attachmentEntityEnum("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    fileName: text("file_name").notNull(),
    fileUrl: text("file_url").notNull(),
    mimeType: text("mime_type"),
    fileSize: integer("file_size"),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("attachments_company_idx").on(t.companyId),
    entityIdx: index("attachments_entity_idx").on(
      t.companyId,
      t.entityType,
      t.entityId
    ),
  })
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at"),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    userUnreadIdx: index("notifications_user_unread_idx").on(
      t.companyId,
      t.userId,
      t.isRead
    ),
    createdAtIdx: index("notifications_created_at_idx").on(t.createdAt),
  })
);
