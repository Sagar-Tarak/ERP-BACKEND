CREATE TYPE "audit_action" AS ENUM('create', 'update', 'delete', 'login', 'logout', 'export', 'approve', 'reject');--> statement-breakpoint
CREATE TYPE "plan_status" AS ENUM('active', 'inactive', 'deprecated');--> statement-breakpoint
CREATE TYPE "subscription_status" AS ENUM('trial', 'active', 'past_due', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "company_user_role" AS ENUM('owner', 'admin', 'purchase_manager', 'purchase_officer', 'store_keeper', 'accounts', 'viewer');--> statement-breakpoint
CREATE TYPE "doc_type" AS ENUM('PR', 'RFQ', 'PO', 'GRN', 'INV', 'PAY');--> statement-breakpoint
CREATE TYPE "address_type" AS ENUM('billing', 'shipping', 'both');--> statement-breakpoint
CREATE TYPE "item_type" AS ENUM('product', 'service', 'asset');--> statement-breakpoint
CREATE TYPE "supplier_status" AS ENUM('active', 'inactive', 'blacklisted');--> statement-breakpoint
CREATE TYPE "tax_type" AS ENUM('percentage', 'fixed');--> statement-breakpoint
CREATE TYPE "uom_type" AS ENUM('weight', 'volume', 'length', 'quantity', 'time', 'other');--> statement-breakpoint
CREATE TYPE "grn_status" AS ENUM('draft', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TYPE "invoice_status" AS ENUM('draft', 'pending', 'approved', 'partially_paid', 'paid', 'overdue', 'cancelled');--> statement-breakpoint
CREATE TYPE "payment_method" AS ENUM('bank_transfer', 'cheque', 'cash', 'online', 'other');--> statement-breakpoint
CREATE TYPE "payment_status" AS ENUM('pending', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "po_status" AS ENUM('draft', 'approved', 'sent', 'acknowledged', 'partially_received', 'received', 'closed', 'cancelled');--> statement-breakpoint
CREATE TYPE "pr_priority" AS ENUM('low', 'medium', 'high', 'urgent');--> statement-breakpoint
CREATE TYPE "pr_status" AS ENUM('draft', 'submitted', 'approved', 'rejected', 'cancelled', 'converted');--> statement-breakpoint
CREATE TYPE "quotation_status" AS ENUM('received', 'under_review', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "rfq_status" AS ENUM('draft', 'sent', 'closed', 'cancelled');--> statement-breakpoint
CREATE TYPE "rfq_vendor_status" AS ENUM('invited', 'viewed', 'quoted', 'declined', 'no_response');--> statement-breakpoint
CREATE TYPE "approval_action_type" AS ENUM('approve', 'reject', 'delegate', 'comment', 'escalate');--> statement-breakpoint
CREATE TYPE "approval_doc_type" AS ENUM('PR', 'RFQ', 'PO', 'GRN', 'INV');--> statement-breakpoint
CREATE TYPE "approval_instance_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "approval_step_status" AS ENUM('pending', 'in_progress', 'approved', 'rejected', 'skipped');--> statement-breakpoint
CREATE TYPE "approver_type" AS ENUM('user', 'role');--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY,
	"company_id" text,
	"user_id" text,
	"action" "audit_action" NOT NULL,
	"table_name" text NOT NULL,
	"record_id" text NOT NULL,
	"old_values" text,
	"new_values" text,
	"metadata" text,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_feature_overrides" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"feature_key" text NOT NULL,
	"is_enabled" boolean NOT NULL,
	"limit_value" integer,
	"reason" text,
	"expires_at" timestamp,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "features" (
	"key" text PRIMARY KEY,
	"name" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"default_value" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_features" (
	"id" text PRIMARY KEY,
	"plan_id" text NOT NULL,
	"feature_key" text NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"limit_value" integer,
	"limit_label" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"slug" text NOT NULL UNIQUE,
	"description" text,
	"monthly_price" numeric(10,2) DEFAULT '0' NOT NULL,
	"yearly_price" numeric(10,2) DEFAULT '0' NOT NULL,
	"status" "plan_status" DEFAULT 'active'::"plan_status" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_admins" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL UNIQUE,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_history" (
	"id" text PRIMARY KEY,
	"subscription_id" text NOT NULL,
	"from_plan_id" text,
	"to_plan_id" text,
	"changed_by" text,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL UNIQUE,
	"plan_id" text NOT NULL,
	"status" "subscription_status" DEFAULT 'trial'::"subscription_status" NOT NULL,
	"trial_ends_at" timestamp,
	"current_period_start" timestamp DEFAULT now() NOT NULL,
	"current_period_end" timestamp NOT NULL,
	"cancelled_at" timestamp,
	"payment_reference" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"slug" text NOT NULL UNIQUE,
	"logo" text,
	"email" text,
	"phone" text,
	"website" text,
	"address_line1" text,
	"address_line2" text,
	"city" text,
	"state" text,
	"country" text DEFAULT 'IN' NOT NULL,
	"postal_code" text,
	"tax_number" text,
	"default_currency" text DEFAULT 'INR' NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"fiscal_year_start" text DEFAULT '04-01' NOT NULL,
	"date_format" text DEFAULT 'DD/MM/YYYY' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_users" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" "company_user_role" DEFAULT 'viewer'::"company_user_role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"invited_by" text,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_sequences" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"document_type" "doc_type" NOT NULL,
	"prefix" text NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL,
	"padding_length" integer DEFAULT 5 NOT NULL,
	"financial_year" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currencies" (
	"code" text PRIMARY KEY,
	"name" text NOT NULL,
	"symbol" text NOT NULL,
	"decimal_places" integer DEFAULT 2 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exchange_rates" (
	"id" text PRIMARY KEY,
	"from_currency" text NOT NULL,
	"to_currency" text NOT NULL,
	"rate" numeric(20,8) NOT NULL,
	"effective_date" timestamp NOT NULL,
	"source" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_categories" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"parent_id" text,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"type" "item_type" DEFAULT 'product'::"item_type" NOT NULL,
	"category_id" text,
	"uom_id" text,
	"tax_rate_id" text,
	"tax_group_id" text,
	"last_purchase_price" numeric(15,4),
	"standard_price" numeric(15,4),
	"min_order_quantity" numeric(15,4),
	"lead_time_days" integer,
	"hsn_code" text,
	"barcode" text,
	"custom_fields" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "supplier_addresses" (
	"id" text PRIMARY KEY,
	"supplier_id" text NOT NULL,
	"type" "address_type" DEFAULT 'both'::"address_type" NOT NULL,
	"address_line1" text NOT NULL,
	"address_line2" text,
	"city" text,
	"state" text,
	"country" text,
	"postal_code" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_contacts" (
	"id" text PRIMARY KEY,
	"supplier_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"designation" text,
	"department" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_items" (
	"id" text PRIMARY KEY,
	"supplier_id" text NOT NULL,
	"item_id" text NOT NULL,
	"supplier_item_code" text,
	"supplier_item_name" text,
	"last_price" numeric(15,4),
	"currency" text,
	"min_order_quantity" numeric(15,4),
	"lead_time_days" integer,
	"is_preferred" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"website" text,
	"tax_number" text,
	"payment_terms" text DEFAULT 'NET30',
	"credit_limit" numeric(15,2),
	"currency" text DEFAULT 'INR' NOT NULL,
	"rating" integer DEFAULT 0,
	"status" "supplier_status" DEFAULT 'active'::"supplier_status" NOT NULL,
	"blacklist_reason" text,
	"notes" text,
	"custom_fields" text,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "tax_group_rates" (
	"id" text PRIMARY KEY,
	"tax_group_id" text NOT NULL,
	"tax_rate_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_groups" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_rates" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"rate" numeric(8,4) NOT NULL,
	"type" "tax_type" DEFAULT 'percentage'::"tax_type" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "units_of_measure" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"abbreviation" text NOT NULL,
	"type" "uom_type" DEFAULT 'quantity'::"uom_type" NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uom_conversions" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"from_uom_id" text NOT NULL,
	"to_uom_id" text NOT NULL,
	"conversion_factor" numeric(20,8) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "warehouses" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"address_line1" text,
	"address_line2" text,
	"city" text,
	"state" text,
	"country" text,
	"postal_code" text,
	"contact_person" text,
	"contact_phone" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goods_receipt_notes" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"grn_number" text NOT NULL,
	"po_id" text NOT NULL,
	"supplier_id" text NOT NULL,
	"warehouse_id" text NOT NULL,
	"received_by" text NOT NULL,
	"received_date" timestamp DEFAULT now() NOT NULL,
	"supplier_delivery_note" text,
	"vehicle_number" text,
	"status" "grn_status" DEFAULT 'draft'::"grn_status" NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grn_items" (
	"id" text PRIMARY KEY,
	"grn_id" text NOT NULL,
	"po_item_id" text NOT NULL,
	"item_id" text,
	"ordered_quantity" numeric(15,4) NOT NULL,
	"received_quantity" numeric(15,4) NOT NULL,
	"accepted_quantity" numeric(15,4) NOT NULL,
	"rejected_quantity" numeric(15,4) DEFAULT '0' NOT NULL,
	"rejection_reason" text,
	"batch_number" text,
	"serial_numbers" text,
	"expiry_date" timestamp,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"payment_number" text NOT NULL,
	"invoice_id" text NOT NULL,
	"supplier_id" text NOT NULL,
	"payment_date" timestamp DEFAULT now() NOT NULL,
	"amount" numeric(15,4) NOT NULL,
	"currency" text NOT NULL,
	"exchange_rate" numeric(20,8) DEFAULT '1' NOT NULL,
	"payment_method" "payment_method" DEFAULT 'bank_transfer'::"payment_method" NOT NULL,
	"reference_number" text,
	"bank_account" text,
	"status" "payment_status" DEFAULT 'pending'::"payment_status" NOT NULL,
	"notes" text,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "po_amendments" (
	"id" text PRIMARY KEY,
	"po_id" text NOT NULL,
	"amendment_number" integer NOT NULL,
	"reason" text NOT NULL,
	"changes" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by" text NOT NULL,
	"approved_by" text,
	"approved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_invoice_items" (
	"id" text PRIMARY KEY,
	"invoice_id" text NOT NULL,
	"po_item_id" text,
	"grn_item_id" text,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"uom_id" text,
	"unit_price" numeric(15,4) NOT NULL,
	"discount_amount" numeric(15,4) DEFAULT '0',
	"tax_rate_id" text,
	"tax_group_id" text,
	"tax_amount" numeric(15,4) DEFAULT '0',
	"total_amount" numeric(15,4) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_invoices" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"invoice_number" text NOT NULL,
	"supplier_invoice_number" text,
	"supplier_id" text NOT NULL,
	"po_id" text,
	"grn_id" text,
	"invoice_date" timestamp DEFAULT now() NOT NULL,
	"due_date" timestamp,
	"currency" text NOT NULL,
	"exchange_rate" numeric(20,8) DEFAULT '1' NOT NULL,
	"status" "invoice_status" DEFAULT 'draft'::"invoice_status" NOT NULL,
	"subtotal" numeric(15,4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"discount_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"paid_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"balance_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"is_matched_with_po" boolean DEFAULT false NOT NULL,
	"is_matched_with_grn" boolean DEFAULT false NOT NULL,
	"match_discrepancy_notes" text,
	"approval_instance_id" text,
	"notes" text,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_order_items" (
	"id" text PRIMARY KEY,
	"po_id" text NOT NULL,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"received_quantity" numeric(15,4) DEFAULT '0' NOT NULL,
	"invoiced_quantity" numeric(15,4) DEFAULT '0' NOT NULL,
	"uom_id" text,
	"unit_price" numeric(15,4) NOT NULL,
	"discount_percent" numeric(8,4) DEFAULT '0',
	"discount_amount" numeric(15,4) DEFAULT '0',
	"tax_rate_id" text,
	"tax_group_id" text,
	"tax_amount" numeric(15,4) DEFAULT '0',
	"total_amount" numeric(15,4) NOT NULL,
	"expected_delivery_date" timestamp,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_orders" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"po_number" text NOT NULL,
	"supplier_id" text NOT NULL,
	"quotation_id" text,
	"pr_id" text,
	"order_date" timestamp DEFAULT now() NOT NULL,
	"expected_delivery_date" timestamp,
	"warehouse_id" text,
	"billing_address" text,
	"shipping_address" text,
	"currency" text NOT NULL,
	"exchange_rate" numeric(20,8) DEFAULT '1' NOT NULL,
	"payment_terms" text,
	"delivery_terms" text,
	"status" "po_status" DEFAULT 'draft'::"po_status" NOT NULL,
	"subtotal" numeric(15,4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"discount_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"shipping_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"received_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"invoiced_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"approval_instance_id" text,
	"sent_at" timestamp,
	"acknowledged_at" timestamp,
	"cancelled_at" timestamp,
	"cancel_reason" text,
	"notes" text,
	"terms_and_conditions" text,
	"custom_fields" text,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_request_items" (
	"id" text PRIMARY KEY,
	"pr_id" text NOT NULL,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"uom_id" text,
	"estimated_unit_price" numeric(15,4),
	"estimated_total_price" numeric(15,4),
	"required_date" timestamp,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_requests" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"pr_number" text NOT NULL,
	"title" text NOT NULL,
	"requested_by" text NOT NULL,
	"department" text,
	"required_date" timestamp,
	"status" "pr_status" DEFAULT 'draft'::"pr_status" NOT NULL,
	"priority" "pr_priority" DEFAULT 'medium'::"pr_priority" NOT NULL,
	"estimated_amount" numeric(15,4),
	"currency" text DEFAULT 'INR' NOT NULL,
	"notes" text,
	"approval_instance_id" text,
	"rejection_reason" text,
	"converted_to_rfq_id" text,
	"converted_to_po_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_for_quotations" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"rfq_number" text NOT NULL,
	"title" text NOT NULL,
	"pr_id" text,
	"created_by" text NOT NULL,
	"submission_deadline" timestamp,
	"currency" text DEFAULT 'INR' NOT NULL,
	"status" "rfq_status" DEFAULT 'draft'::"rfq_status" NOT NULL,
	"notes" text,
	"terms_and_conditions" text,
	"approval_instance_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rfq_items" (
	"id" text PRIMARY KEY,
	"rfq_id" text NOT NULL,
	"pr_item_id" text,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"uom_id" text,
	"target_price" numeric(15,4),
	"required_date" timestamp,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rfq_vendors" (
	"id" text PRIMARY KEY,
	"rfq_id" text NOT NULL,
	"supplier_id" text NOT NULL,
	"status" "rfq_vendor_status" DEFAULT 'invited'::"rfq_vendor_status" NOT NULL,
	"invited_at" timestamp DEFAULT now() NOT NULL,
	"viewed_at" timestamp,
	"responded_at" timestamp,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "vendor_quotation_items" (
	"id" text PRIMARY KEY,
	"quotation_id" text NOT NULL,
	"rfq_item_id" text,
	"item_id" text,
	"description" text NOT NULL,
	"quantity" numeric(15,4) NOT NULL,
	"uom_id" text,
	"unit_price" numeric(15,4) NOT NULL,
	"discount_percent" numeric(8,4) DEFAULT '0',
	"discount_amount" numeric(15,4) DEFAULT '0',
	"tax_rate_id" text,
	"tax_group_id" text,
	"tax_amount" numeric(15,4) DEFAULT '0',
	"total_amount" numeric(15,4) NOT NULL,
	"delivery_days" integer,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vendor_quotations" (
	"id" text PRIMARY KEY,
	"rfq_id" text NOT NULL,
	"supplier_id" text NOT NULL,
	"quotation_number" text,
	"quoted_at" timestamp DEFAULT now() NOT NULL,
	"valid_until" timestamp,
	"currency" text NOT NULL,
	"exchange_rate" numeric(20,8) DEFAULT '1',
	"payment_terms" text,
	"delivery_days" integer,
	"delivery_terms" text,
	"subtotal" numeric(15,4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"discount_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(15,4) DEFAULT '0' NOT NULL,
	"status" "quotation_status" DEFAULT 'received'::"quotation_status" NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_actions" (
	"id" text PRIMARY KEY,
	"instance_id" text NOT NULL,
	"instance_step_id" text NOT NULL,
	"action_type" "approval_action_type" NOT NULL,
	"acted_by" text NOT NULL,
	"delegated_to" text,
	"comment" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_instance_steps" (
	"id" text PRIMARY KEY,
	"instance_id" text NOT NULL,
	"template_step_id" text NOT NULL,
	"step_number" integer NOT NULL,
	"status" "approval_step_status" DEFAULT 'pending'::"approval_step_status" NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp,
	"due_at" timestamp,
	"escalated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_instances" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"template_id" text NOT NULL,
	"document_type" "approval_doc_type" NOT NULL,
	"document_id" text NOT NULL,
	"document_number" text NOT NULL,
	"status" "approval_instance_status" DEFAULT 'pending'::"approval_instance_status" NOT NULL,
	"current_step" integer DEFAULT 1 NOT NULL,
	"total_steps" integer DEFAULT 1 NOT NULL,
	"submitted_by" text NOT NULL,
	"submitted_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_rules" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"document_type" "approval_doc_type" NOT NULL,
	"template_id" text NOT NULL,
	"condition_field" text,
	"condition_operator" text,
	"condition_value" text,
	"priority" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_step_approvers" (
	"id" text PRIMARY KEY,
	"step_id" text NOT NULL,
	"approver_type" "approver_type" NOT NULL,
	"user_id" text,
	"role" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_template_steps" (
	"id" text PRIMARY KEY,
	"template_id" text NOT NULL,
	"step_number" integer NOT NULL,
	"name" text NOT NULL,
	"require_all" boolean DEFAULT false NOT NULL,
	"timeout_hours" integer,
	"escalate_to" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_templates" (
	"id" text PRIMARY KEY,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"document_type" "approval_doc_type" NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "audit_logs_company_idx" ON "audit_logs" ("company_id");--> statement-breakpoint
CREATE INDEX "audit_logs_table_record_idx" ON "audit_logs" ("table_name","record_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_user_idx" ON "audit_logs" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "company_feature_overrides_uniq" ON "company_feature_overrides" ("company_id","feature_key");--> statement-breakpoint
CREATE INDEX "company_feature_overrides_company_idx" ON "company_feature_overrides" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_features_plan_feature_uniq" ON "plan_features" ("plan_id","feature_key");--> statement-breakpoint
CREATE INDEX "sub_history_subscription_idx" ON "subscription_history" ("subscription_id");--> statement-breakpoint
CREATE UNIQUE INDEX "company_users_company_user_uniq" ON "company_users" ("company_id","user_id");--> statement-breakpoint
CREATE INDEX "company_users_company_idx" ON "company_users" ("company_id");--> statement-breakpoint
CREATE INDEX "company_users_user_idx" ON "company_users" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "doc_seq_company_type_year_uniq" ON "document_sequences" ("company_id","document_type","financial_year");--> statement-breakpoint
CREATE INDEX "exchange_rates_currency_date_idx" ON "exchange_rates" ("from_currency","to_currency","effective_date");--> statement-breakpoint
CREATE INDEX "item_categories_company_idx" ON "item_categories" ("company_id");--> statement-breakpoint
CREATE INDEX "item_categories_parent_idx" ON "item_categories" ("parent_id");--> statement-breakpoint
CREATE INDEX "items_company_idx" ON "items" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "items_company_code_uniq" ON "items" ("company_id","code");--> statement-breakpoint
CREATE INDEX "items_category_idx" ON "items" ("category_id");--> statement-breakpoint
CREATE INDEX "items_type_idx" ON "items" ("company_id","type");--> statement-breakpoint
CREATE INDEX "supplier_addresses_supplier_idx" ON "supplier_addresses" ("supplier_id");--> statement-breakpoint
CREATE INDEX "supplier_contacts_supplier_idx" ON "supplier_contacts" ("supplier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_items_uniq" ON "supplier_items" ("supplier_id","item_id");--> statement-breakpoint
CREATE INDEX "supplier_items_item_idx" ON "supplier_items" ("item_id");--> statement-breakpoint
CREATE INDEX "supplier_items_preferred_idx" ON "supplier_items" ("item_id","is_preferred");--> statement-breakpoint
CREATE INDEX "suppliers_company_idx" ON "suppliers" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "suppliers_company_code_uniq" ON "suppliers" ("company_id","code");--> statement-breakpoint
CREATE INDEX "suppliers_status_idx" ON "suppliers" ("company_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_group_rates_uniq" ON "tax_group_rates" ("tax_group_id","tax_rate_id");--> statement-breakpoint
CREATE INDEX "tax_groups_company_idx" ON "tax_groups" ("company_id");--> statement-breakpoint
CREATE INDEX "tax_rates_company_idx" ON "tax_rates" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_rates_company_code_uniq" ON "tax_rates" ("company_id","code");--> statement-breakpoint
CREATE INDEX "uom_company_idx" ON "units_of_measure" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uom_company_abbrev_uniq" ON "units_of_measure" ("company_id","abbreviation");--> statement-breakpoint
CREATE UNIQUE INDEX "uom_conversions_from_to_uniq" ON "uom_conversions" ("company_id","from_uom_id","to_uom_id");--> statement-breakpoint
CREATE INDEX "warehouses_company_idx" ON "warehouses" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "warehouses_company_code_uniq" ON "warehouses" ("company_id","code");--> statement-breakpoint
CREATE INDEX "grn_company_idx" ON "goods_receipt_notes" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "grn_company_number_uniq" ON "goods_receipt_notes" ("company_id","grn_number");--> statement-breakpoint
CREATE INDEX "grn_po_idx" ON "goods_receipt_notes" ("po_id");--> statement-breakpoint
CREATE INDEX "grn_received_date_idx" ON "goods_receipt_notes" ("company_id","received_date");--> statement-breakpoint
CREATE INDEX "grn_items_grn_idx" ON "grn_items" ("grn_id");--> statement-breakpoint
CREATE INDEX "grn_items_po_item_idx" ON "grn_items" ("po_item_id");--> statement-breakpoint
CREATE INDEX "payments_company_idx" ON "payments" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_company_number_uniq" ON "payments" ("company_id","payment_number");--> statement-breakpoint
CREATE INDEX "payments_invoice_idx" ON "payments" ("invoice_id");--> statement-breakpoint
CREATE INDEX "payments_supplier_idx" ON "payments" ("supplier_id");--> statement-breakpoint
CREATE INDEX "payments_status_idx" ON "payments" ("company_id","status");--> statement-breakpoint
CREATE INDEX "po_amendments_po_idx" ON "po_amendments" ("po_id");--> statement-breakpoint
CREATE UNIQUE INDEX "po_amendments_po_num_uniq" ON "po_amendments" ("po_id","amendment_number");--> statement-breakpoint
CREATE INDEX "inv_items_invoice_idx" ON "purchase_invoice_items" ("invoice_id");--> statement-breakpoint
CREATE INDEX "inv_company_idx" ON "purchase_invoices" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "inv_company_number_uniq" ON "purchase_invoices" ("company_id","invoice_number");--> statement-breakpoint
CREATE INDEX "inv_supplier_idx" ON "purchase_invoices" ("supplier_id");--> statement-breakpoint
CREATE INDEX "inv_status_idx" ON "purchase_invoices" ("company_id","status");--> statement-breakpoint
CREATE INDEX "inv_due_date_idx" ON "purchase_invoices" ("company_id","due_date");--> statement-breakpoint
CREATE INDEX "po_items_po_idx" ON "purchase_order_items" ("po_id");--> statement-breakpoint
CREATE INDEX "po_company_idx" ON "purchase_orders" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "po_company_number_uniq" ON "purchase_orders" ("company_id","po_number");--> statement-breakpoint
CREATE INDEX "po_supplier_idx" ON "purchase_orders" ("supplier_id");--> statement-breakpoint
CREATE INDEX "po_status_idx" ON "purchase_orders" ("company_id","status");--> statement-breakpoint
CREATE INDEX "po_order_date_idx" ON "purchase_orders" ("company_id","order_date");--> statement-breakpoint
CREATE INDEX "pr_items_pr_idx" ON "purchase_request_items" ("pr_id");--> statement-breakpoint
CREATE INDEX "pr_company_idx" ON "purchase_requests" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pr_company_number_uniq" ON "purchase_requests" ("company_id","pr_number");--> statement-breakpoint
CREATE INDEX "pr_status_idx" ON "purchase_requests" ("company_id","status");--> statement-breakpoint
CREATE INDEX "pr_requested_by_idx" ON "purchase_requests" ("requested_by");--> statement-breakpoint
CREATE INDEX "pr_required_date_idx" ON "purchase_requests" ("company_id","required_date");--> statement-breakpoint
CREATE INDEX "rfq_company_idx" ON "request_for_quotations" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rfq_company_number_uniq" ON "request_for_quotations" ("company_id","rfq_number");--> statement-breakpoint
CREATE INDEX "rfq_status_idx" ON "request_for_quotations" ("company_id","status");--> statement-breakpoint
CREATE INDEX "rfq_items_rfq_idx" ON "rfq_items" ("rfq_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rfq_vendors_rfq_supplier_uniq" ON "rfq_vendors" ("rfq_id","supplier_id");--> statement-breakpoint
CREATE INDEX "rfq_vendors_rfq_idx" ON "rfq_vendors" ("rfq_id");--> statement-breakpoint
CREATE INDEX "rfq_vendors_supplier_idx" ON "rfq_vendors" ("supplier_id");--> statement-breakpoint
CREATE INDEX "vq_items_quotation_idx" ON "vendor_quotation_items" ("quotation_id");--> statement-breakpoint
CREATE INDEX "vendor_quotations_rfq_idx" ON "vendor_quotations" ("rfq_id");--> statement-breakpoint
CREATE INDEX "vendor_quotations_supplier_idx" ON "vendor_quotations" ("supplier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "vendor_quotations_rfq_supplier_uniq" ON "vendor_quotations" ("rfq_id","supplier_id");--> statement-breakpoint
CREATE INDEX "approval_actions_instance_idx" ON "approval_actions" ("instance_id");--> statement-breakpoint
CREATE INDEX "approval_actions_step_idx" ON "approval_actions" ("instance_step_id");--> statement-breakpoint
CREATE INDEX "approval_actions_acted_by_idx" ON "approval_actions" ("acted_by");--> statement-breakpoint
CREATE INDEX "approval_instance_steps_instance_idx" ON "approval_instance_steps" ("instance_id");--> statement-breakpoint
CREATE UNIQUE INDEX "approval_instance_steps_uniq" ON "approval_instance_steps" ("instance_id","step_number");--> statement-breakpoint
CREATE INDEX "approval_instances_company_idx" ON "approval_instances" ("company_id");--> statement-breakpoint
CREATE INDEX "approval_instances_document_idx" ON "approval_instances" ("document_type","document_id");--> statement-breakpoint
CREATE INDEX "approval_instances_status_idx" ON "approval_instances" ("company_id","status");--> statement-breakpoint
CREATE INDEX "approval_rules_company_type_idx" ON "approval_rules" ("company_id","document_type");--> statement-breakpoint
CREATE INDEX "approval_rules_priority_idx" ON "approval_rules" ("company_id","document_type","priority");--> statement-breakpoint
CREATE INDEX "approval_step_approvers_step_idx" ON "approval_step_approvers" ("step_id");--> statement-breakpoint
CREATE INDEX "approval_steps_template_idx" ON "approval_template_steps" ("template_id");--> statement-breakpoint
CREATE UNIQUE INDEX "approval_steps_template_num_uniq" ON "approval_template_steps" ("template_id","step_number");--> statement-breakpoint
CREATE INDEX "approval_templates_company_idx" ON "approval_templates" ("company_id");--> statement-breakpoint
CREATE INDEX "approval_templates_company_type_idx" ON "approval_templates" ("company_id","document_type");--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "company_feature_overrides" ADD CONSTRAINT "company_feature_overrides_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_feature_overrides" ADD CONSTRAINT "company_feature_overrides_feature_key_features_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "features"("key") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_feature_overrides" ADD CONSTRAINT "company_feature_overrides_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_plan_id_plans_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_feature_key_features_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "features"("key") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "platform_admins" ADD CONSTRAINT "platform_admins_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscription_history" ADD CONSTRAINT "subscription_history_subscription_id_subscriptions_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscription_history" ADD CONSTRAINT "subscription_history_from_plan_id_plans_id_fkey" FOREIGN KEY ("from_plan_id") REFERENCES "plans"("id");--> statement-breakpoint
ALTER TABLE "subscription_history" ADD CONSTRAINT "subscription_history_to_plan_id_plans_id_fkey" FOREIGN KEY ("to_plan_id") REFERENCES "plans"("id");--> statement-breakpoint
ALTER TABLE "subscription_history" ADD CONSTRAINT "subscription_history_changed_by_users_id_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id");--> statement-breakpoint
ALTER TABLE "company_users" ADD CONSTRAINT "company_users_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_users" ADD CONSTRAINT "company_users_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "company_users" ADD CONSTRAINT "company_users_invited_by_users_id_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "document_sequences" ADD CONSTRAINT "document_sequences_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_from_currency_currencies_code_fkey" FOREIGN KEY ("from_currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_to_currency_currencies_code_fkey" FOREIGN KEY ("to_currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "item_categories" ADD CONSTRAINT "item_categories_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "item_categories" ADD CONSTRAINT "item_categories_parent_id_item_categories_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "item_categories"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_category_id_item_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "item_categories"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "supplier_addresses" ADD CONSTRAINT "supplier_addresses_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "supplier_contacts" ADD CONSTRAINT "supplier_contacts_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "supplier_items" ADD CONSTRAINT "supplier_items_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "supplier_items" ADD CONSTRAINT "supplier_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "supplier_items" ADD CONSTRAINT "supplier_items_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "tax_group_rates" ADD CONSTRAINT "tax_group_rates_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tax_group_rates" ADD CONSTRAINT "tax_group_rates_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tax_groups" ADD CONSTRAINT "tax_groups_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "units_of_measure" ADD CONSTRAINT "units_of_measure_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "uom_conversions" ADD CONSTRAINT "uom_conversions_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "uom_conversions" ADD CONSTRAINT "uom_conversions_from_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("from_uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "uom_conversions" ADD CONSTRAINT "uom_conversions_to_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("to_uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_po_id_purchase_orders_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id");--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_warehouse_id_warehouses_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id");--> statement-breakpoint
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_received_by_users_id_fkey" FOREIGN KEY ("received_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "grn_items" ADD CONSTRAINT "grn_items_grn_id_goods_receipt_notes_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "goods_receipt_notes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "grn_items" ADD CONSTRAINT "grn_items_po_item_id_purchase_order_items_id_fkey" FOREIGN KEY ("po_item_id") REFERENCES "purchase_order_items"("id");--> statement-breakpoint
ALTER TABLE "grn_items" ADD CONSTRAINT "grn_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_invoice_id_purchase_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "purchase_invoices"("id");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "po_amendments" ADD CONSTRAINT "po_amendments_po_id_purchase_orders_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "po_amendments" ADD CONSTRAINT "po_amendments_requested_by_users_id_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "po_amendments" ADD CONSTRAINT "po_amendments_approved_by_users_id_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_invoice_id_purchase_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "purchase_invoices"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_po_item_id_purchase_order_items_id_fkey" FOREIGN KEY ("po_item_id") REFERENCES "purchase_order_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_grn_item_id_grn_items_id_fkey" FOREIGN KEY ("grn_item_id") REFERENCES "grn_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_po_id_purchase_orders_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_grn_id_goods_receipt_notes_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "goods_receipt_notes"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_po_id_purchase_orders_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id");--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id");--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_quotation_id_vendor_quotations_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "vendor_quotations"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_pr_id_purchase_requests_id_fkey" FOREIGN KEY ("pr_id") REFERENCES "purchase_requests"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_warehouse_id_warehouses_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id");--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_request_items" ADD CONSTRAINT "purchase_request_items_pr_id_purchase_requests_id_fkey" FOREIGN KEY ("pr_id") REFERENCES "purchase_requests"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_request_items" ADD CONSTRAINT "purchase_request_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_request_items" ADD CONSTRAINT "purchase_request_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_requested_by_users_id_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_pr_id_purchase_requests_id_fkey" FOREIGN KEY ("pr_id") REFERENCES "purchase_requests"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "rfq_items" ADD CONSTRAINT "rfq_items_rfq_id_request_for_quotations_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "request_for_quotations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "rfq_items" ADD CONSTRAINT "rfq_items_pr_item_id_purchase_request_items_id_fkey" FOREIGN KEY ("pr_item_id") REFERENCES "purchase_request_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "rfq_items" ADD CONSTRAINT "rfq_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "rfq_items" ADD CONSTRAINT "rfq_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "rfq_vendors" ADD CONSTRAINT "rfq_vendors_rfq_id_request_for_quotations_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "request_for_quotations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "rfq_vendors" ADD CONSTRAINT "rfq_vendors_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_quotation_id_vendor_quotations_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "vendor_quotations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_rfq_item_id_rfq_items_id_fkey" FOREIGN KEY ("rfq_item_id") REFERENCES "rfq_items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_uom_id_units_of_measure_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "units_of_measure"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_tax_rate_id_tax_rates_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotation_items" ADD CONSTRAINT "vendor_quotation_items_tax_group_id_tax_groups_id_fkey" FOREIGN KEY ("tax_group_id") REFERENCES "tax_groups"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotations" ADD CONSTRAINT "vendor_quotations_rfq_id_request_for_quotations_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "request_for_quotations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "vendor_quotations" ADD CONSTRAINT "vendor_quotations_supplier_id_suppliers_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id");--> statement-breakpoint
ALTER TABLE "vendor_quotations" ADD CONSTRAINT "vendor_quotations_currency_currencies_code_fkey" FOREIGN KEY ("currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_instance_id_approval_instances_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "approval_instances"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_poDRmqOS3m1C_fkey" FOREIGN KEY ("instance_step_id") REFERENCES "approval_instance_steps"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_acted_by_users_id_fkey" FOREIGN KEY ("acted_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_delegated_to_users_id_fkey" FOREIGN KEY ("delegated_to") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "approval_instance_steps" ADD CONSTRAINT "approval_instance_steps_instance_id_approval_instances_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "approval_instances"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_instance_steps" ADD CONSTRAINT "approval_instance_steps_XGB14sEFvCqA_fkey" FOREIGN KEY ("template_step_id") REFERENCES "approval_template_steps"("id");--> statement-breakpoint
ALTER TABLE "approval_instances" ADD CONSTRAINT "approval_instances_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_instances" ADD CONSTRAINT "approval_instances_template_id_approval_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "approval_templates"("id");--> statement-breakpoint
ALTER TABLE "approval_instances" ADD CONSTRAINT "approval_instances_submitted_by_users_id_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "approval_rules" ADD CONSTRAINT "approval_rules_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_rules" ADD CONSTRAINT "approval_rules_template_id_approval_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "approval_templates"("id");--> statement-breakpoint
ALTER TABLE "approval_step_approvers" ADD CONSTRAINT "approval_step_approvers_step_id_approval_template_steps_id_fkey" FOREIGN KEY ("step_id") REFERENCES "approval_template_steps"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_step_approvers" ADD CONSTRAINT "approval_step_approvers_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "approval_template_steps" ADD CONSTRAINT "approval_template_steps_template_id_approval_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "approval_templates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_template_steps" ADD CONSTRAINT "approval_template_steps_escalate_to_users_id_fkey" FOREIGN KEY ("escalate_to") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "approval_templates" ADD CONSTRAINT "approval_templates_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approval_templates" ADD CONSTRAINT "approval_templates_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");