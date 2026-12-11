ALTER TABLE "exchange_rates" DROP CONSTRAINT "exchange_rates_from_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "exchange_rates" DROP CONSTRAINT "exchange_rates_to_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "supplier_items" DROP CONSTRAINT "supplier_items_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "suppliers" DROP CONSTRAINT "suppliers_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "payments" DROP CONSTRAINT "payments_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "purchase_invoices" DROP CONSTRAINT "purchase_invoices_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "purchase_orders" DROP CONSTRAINT "purchase_orders_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "purchase_requests" DROP CONSTRAINT "purchase_requests_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "request_for_quotations" DROP CONSTRAINT "request_for_quotations_currency_currencies_code_fkey";--> statement-breakpoint
ALTER TABLE "vendor_quotations" DROP CONSTRAINT "vendor_quotations_currency_currencies_code_fkey";--> statement-breakpoint
DROP TABLE "currencies";--> statement-breakpoint
DROP TABLE "exchange_rates";--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "exchange_rate";--> statement-breakpoint
ALTER TABLE "purchase_invoices" DROP COLUMN "exchange_rate";--> statement-breakpoint
ALTER TABLE "purchase_orders" DROP COLUMN "exchange_rate";--> statement-breakpoint
ALTER TABLE "vendor_quotations" DROP COLUMN "exchange_rate";