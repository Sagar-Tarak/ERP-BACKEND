CREATE TYPE "code_date_format" AS ENUM('none', 'YYYY', 'YY', 'YYYY-YY', 'YYYYMM', 'YYMM');--> statement-breakpoint
CREATE TYPE "code_module" AS ENUM('PR', 'RFQ', 'PO', 'GRN', 'INV', 'PAY', 'RET', 'ITEM', 'SUPPLIER', 'WAREHOUSE', 'DEPARTMENT', 'COST_CENTER');--> statement-breakpoint
CREATE TYPE "code_reset_frequency" AS ENUM('never', 'yearly', 'monthly');--> statement-breakpoint
CREATE TYPE "invitation_status" AS ENUM('pending', 'accepted', 'expired', 'revoked');--> statement-breakpoint
CREATE TYPE "return_status" AS ENUM('draft', 'submitted', 'approved', 'sent', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "attachment_entity_type" AS ENUM('PR', 'RFQ', 'QUOTATION', 'PO', 'GRN', 'INV', 'PAY', 'RET', 'SUPPLIER', 'ITEM');--> statement-breakpoint
CREATE TYPE "notification_type" AS ENUM('approval_requested', 'approval_approved', 'approval_rejected', 'po_sent', 'grn_received', 'invoice_overdue', 'invitation_received', 'system');--> statement-breakpoint
ALTER TYPE "approval_doc_type" ADD VALUE 'RET';--> statement-breakpoint
CREATE TABLE "code_configurations" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"module" "code_module" NOT NULL,
	"is_auto_generated" boolean DEFAULT true NOT NULL,
	"allow_manual_override" boolean DEFAULT false NOT NULL,
	"prefix" text NOT NULL,
	"suffix" text DEFAULT '' NOT NULL,
	"separator" text DEFAULT '-' NOT NULL,
	"date_format" "code_date_format" DEFAULT 'YYYY-YY'::"code_date_format" NOT NULL,
	"reset_frequency" "code_reset_frequency" DEFAULT 'yearly'::"code_reset_frequency" NOT NULL,
	"padding_length" integer DEFAULT 5 NOT NULL,
	"start_number" integer DEFAULT 1 NOT NULL,
	"sample_output" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "code_sequences" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"module" "code_module" NOT NULL,
	"period_key" text DEFAULT 'GLOBAL' NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_invitations" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"email" text NOT NULL,
	"role" "company_user_role" DEFAULT 'viewer'::"company_user_role" NOT NULL,
	"token" text NOT NULL UNIQUE,
	"status" "invitation_status" DEFAULT 'pending'::"invitation_status" NOT NULL,
	"invited_by" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"accepted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"department_id" text,
	"cost_center_id" text,
	"financial_year" text NOT NULL,
	"allocated_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"committed_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"spent_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cost_centers" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"department_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "departments" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"head_user_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "payment_terms" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"days" integer DEFAULT 0 NOT NULL,
	"description" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "purchase_return_items" (
	"id" text PRIMARY KEY,
	"return_id" text NOT NULL,
	"grn_item_id" text,
	"po_item_id" text,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"uom_id" text,
	"unit_price" numeric(15,4) NOT NULL,
	"tax_rate_id" text,
	"tax_group_id" text,
	"tax_amount" numeric(15,4) DEFAULT '0',
	"total_amount" numeric(15,4) NOT NULL,
	"reason" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_returns" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"return_number" text NOT NULL,
	"debit_note_number" text,
	"supplier_id" text NOT NULL,
	"po_id" text,
	"grn_id" text,
	"invoice_id" text,
	"warehouse_id" text,
	"return_date" timestamp DEFAULT now() NOT NULL,
	"reason" text NOT NULL,
	"status" "return_status" DEFAULT 'draft'::"return_status" NOT NULL,
	"subtotal" numeric(15,4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"approval_instance_id" text,
	"notes" text,
	"created_by" text NOT NULL,
	"updated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attachments" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"entity_type" "attachment_entity_type" NOT NULL,
	"entity_id" text NOT NULL,
	"file_name" text NOT NULL,
	"file_url" text NOT NULL,
	"mime_type" text,
	"file_size" integer,
	"uploaded_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"user_id" text NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"entity_type" text,
	"entity_id" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "document_sequences";--> statement-breakpoint
ALTER TABLE "item_categories" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "payment_terms_id" text;--> statement-breakpoint
ALTER TABLE "tax_groups" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "tax_rates" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "warehouses" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD COLUMN "pr_item_id" text;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD COLUMN "quotation_item_id" text;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD COLUMN "payment_terms_id" text;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD COLUMN "department_id" text;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD COLUMN "cost_center_id" text;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "vendor_quotations" ADD COLUMN "payment_terms_id" text;--> statement-breakpoint
ALTER TABLE "purchase_requests" DROP COLUMN "department";--> statement-breakpoint
DROP INDEX "tax_rates_company_code_uniq";--> statement-breakpoint
CREATE UNIQUE INDEX "tax_rates_company_code_uniq" ON "tax_rates" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
DROP INDEX "warehouses_company_code_uniq";--> statement-breakpoint
CREATE UNIQUE INDEX "warehouses_company_code_uniq" ON "warehouses" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "code_config_company_module_uniq" ON "code_configurations" ("company_id","module");--> statement-breakpoint
CREATE UNIQUE INDEX "code_seq_company_module_period_uniq" ON "code_sequences" ("company_id","module","period_key");--> statement-breakpoint
CREATE INDEX "company_invitations_company_idx" ON "company_invitations" ("company_id");--> statement-breakpoint
CREATE INDEX "company_invitations_email_idx" ON "company_invitations" ("company_id","email");--> statement-breakpoint
CREATE INDEX "budgets_company_fy_idx" ON "budgets" ("company_id","financial_year");--> statement-breakpoint
CREATE INDEX "cost_centers_company_idx" ON "cost_centers" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cost_centers_company_code_uniq" ON "cost_centers" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "departments_company_idx" ON "departments" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "departments_company_code_uniq" ON "departments" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "payment_terms_company_idx" ON "payment_terms" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_terms_company_code_uniq" ON "payment_terms" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "grn_company_supplier_idx" ON "goods_receipt_notes" ("company_id","supplier_id");--> statement-breakpoint
CREATE INDEX "payments_company_supplier_idx" ON "payments" ("company_id","supplier_id");--> statement-breakpoint
CREATE INDEX "inv_company_supplier_idx" ON "purchase_invoices" ("company_id","supplier_id");--> statement-breakpoint
CREATE INDEX "po_company_supplier_idx" ON "purchase_orders" ("company_id","supplier_id");--> statement-breakpoint
CREATE INDEX "return_items_return_idx" ON "purchase_return_items" ("return_id");--> statement-breakpoint
CREATE INDEX "returns_company_idx" ON "purchase_returns" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "returns_company_number_uniq" ON "purchase_returns" ("company_id","return_number");--> statement-breakpoint
CREATE INDEX "returns_company_supplier_idx" ON "purchase_returns" ("company_id","supplier_id");--> statement-breakpoint
CREATE INDEX "returns_status_idx" ON "purchase_returns" ("company_id","status");--> statement-breakpoint
CREATE INDEX "attachments_company_idx" ON "attachments" ("company_id");--> statement-breakpoint
CREATE INDEX "attachments_entity_idx" ON "attachments" ("company_id","entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "notifications_user_unread_idx" ON "notifications" ("company_id","user_id","is_read");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" ("created_at");--> statement-breakpoint
ALTER TABLE "code_configurations" ADD CONSTRAINT "code_configurations_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "code_sequences" ADD CONSTRAINT "code_sequences_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_invited_by_users_id_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_cost_center_id_cost_centers_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_head_user_id_users_id_fkey" FOREIGN KEY ("head_user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "payment_terms" ADD CONSTRAINT "payment_terms_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_payment_terms_id_payment_terms_id_fkey" FOREIGN KEY ("payment_terms_id") REFERENCES "payment_terms"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_pr_item_id_purchase_request_items_id_fkey" FOREIGN KEY ("pr_item_id") REFERENCES "purchase_request_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_jyRZ1RQtPDp9_fkey" FOREIGN KEY ("quotation_item_id") REFERENCES "vendor_quotation_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_payment_terms_id_payment_terms_id_fkey" FOREIGN KEY ("payment_terms_id") REFERENCES "payment_terms"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_cost_center_id_cost_centers_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_return_id_purchase_returns_id_fkey" FOREIGN KEY ("return_id") REFERENCES "purchase_returns"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_grn_item_id_grn_items_id_fkey" FOREIGN KEY ("grn_item_id") REFERENCES "grn_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_po_item_id_purchase_order_items_id_fkey" FOREIGN KEY ("po_item_id") REFERENCES "purchase_order_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id");--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id");--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_po_id_purchase_orders_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_grn_id_goods_receipt_notes_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "goods_receipt_notes"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_invoice_id_purchase_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "purchase_invoices"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_warehouse_id_warehouses_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id");--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_tCYn4NmYI5rI_fkey" FOREIGN KEY ("approval_instance_id") REFERENCES "approval_instances"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotations" ADD CONSTRAINT "vendor_quotations_payment_terms_id_payment_terms_id_fkey" FOREIGN KEY ("payment_terms_id") REFERENCES "payment_terms"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_users_id_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
DROP TYPE "doc_type";