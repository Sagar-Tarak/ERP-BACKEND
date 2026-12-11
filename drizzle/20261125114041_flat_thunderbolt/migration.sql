ALTER TABLE "supplier_items" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "suppliers" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "purchase_invoices" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "purchase_orders" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "purchase_requests" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "request_for_quotations" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "vendor_quotations" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "audit_logs" ALTER COLUMN "old_values" SET DATA TYPE jsonb USING "old_values"::jsonb;--> statement-breakpoint
ALTER TABLE "audit_logs" ALTER COLUMN "new_values" SET DATA TYPE jsonb USING "new_values"::jsonb;--> statement-breakpoint
ALTER TABLE "audit_logs" ALTER COLUMN "metadata" SET DATA TYPE jsonb USING "metadata"::jsonb;--> statement-breakpoint
ALTER TABLE "items" ALTER COLUMN "custom_fields" SET DATA TYPE jsonb USING "custom_fields"::jsonb;--> statement-breakpoint
ALTER TABLE "suppliers" ALTER COLUMN "custom_fields" SET DATA TYPE jsonb USING "custom_fields"::jsonb;--> statement-breakpoint
ALTER TABLE "grn_items" ALTER COLUMN "serial_numbers" SET DATA TYPE jsonb USING "serial_numbers"::jsonb;--> statement-breakpoint
ALTER TABLE "po_amendments" ALTER COLUMN "changes" SET DATA TYPE jsonb USING "changes"::jsonb;--> statement-breakpoint
ALTER TABLE "purchase_orders" ALTER COLUMN "custom_fields" SET DATA TYPE jsonb USING "custom_fields"::jsonb;--> statement-breakpoint
DROP INDEX "items_company_code_uniq";--> statement-breakpoint
CREATE UNIQUE INDEX "items_company_code_uniq" ON "items" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
DROP INDEX "suppliers_company_code_uniq";--> statement-breakpoint
CREATE UNIQUE INDEX "suppliers_company_code_uniq" ON "suppliers" ("company_id","code") WHERE "deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_oCWkKk0P4rVV_fkey" FOREIGN KEY ("approval_instance_id") REFERENCES "approval_instances"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_approval_instance_id_approval_instances_id_fkey" FOREIGN KEY ("approval_instance_id") REFERENCES "approval_instances"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_NXTriJF3mwrF_fkey" FOREIGN KEY ("approval_instance_id") REFERENCES "approval_instances"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_Lj9Pk7clYc7Z_fkey" FOREIGN KEY ("converted_to_rfq_id") REFERENCES "request_for_quotations"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_converted_to_po_id_purchase_orders_id_fkey" FOREIGN KEY ("converted_to_po_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_ljJkWgHKWyeu_fkey" FOREIGN KEY ("approval_instance_id") REFERENCES "approval_instances"("id") ON DELETE SET NULL;