-- DropForeignKey
ALTER TABLE "account_ledger_entries" DROP CONSTRAINT "account_ledger_entries_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "approval_instances" DROP CONSTRAINT "approval_instances_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "bank_accounts" DROP CONSTRAINT "bank_accounts_ledger_account_id_ledger_accounts_id_fkey";

-- DropForeignKey
ALTER TABLE "budgets" DROP CONSTRAINT "budgets_cost_center_id_cost_centers_id_fkey";

-- DropForeignKey
ALTER TABLE "budgets" DROP CONSTRAINT "budgets_department_id_departments_id_fkey";

-- DropForeignKey
ALTER TABLE "company_access_roles" DROP CONSTRAINT "company_access_roles_company_id_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_AASQqLLRuFd6_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_FEiiNHPC97SJ_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_IutIK8vDyMHv_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_bI309TWxHjem_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_caiPnkzr8Oui_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_sewuBuRo37dr_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_tknMfKeLBJv9_fkey";

-- DropForeignKey
ALTER TABLE "company_accounting_settings" DROP CONSTRAINT "company_accounting_settings_uZTFHk7ta0OB_fkey";

-- DropForeignKey
ALTER TABLE "cost_centers" DROP CONSTRAINT "cost_centers_department_id_departments_id_fkey";

-- DropForeignKey
ALTER TABLE "financial_periods" DROP CONSTRAINT "financial_periods_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "financial_periods" DROP CONSTRAINT "financial_periods_financial_year_id_financial_years_id_fkey";

-- DropForeignKey
ALTER TABLE "financial_years" DROP CONSTRAINT "financial_years_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "goods_receipt_notes" DROP CONSTRAINT "goods_receipt_notes_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "items" DROP CONSTRAINT "items_category_id_item_categories_id_fkey";

-- DropForeignKey
ALTER TABLE "items" DROP CONSTRAINT "items_purchase_account_id_ledger_accounts_id_fkey";

-- DropForeignKey
ALTER TABLE "items" DROP CONSTRAINT "items_tax_rate_id_tax_rates_id_fkey";

-- DropForeignKey
ALTER TABLE "items" DROP CONSTRAINT "items_uom_id_units_of_measure_id_fkey";

-- DropForeignKey
ALTER TABLE "ledger_accounts" DROP CONSTRAINT "ledger_accounts_group_id_account_groups_id_fkey";

-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "purchase_invoices" DROP CONSTRAINT "purchase_invoices_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "purchase_orders" DROP CONSTRAINT "purchase_orders_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "purchase_requests" DROP CONSTRAINT "purchase_requests_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "purchase_returns" DROP CONSTRAINT "purchase_returns_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "request_for_quotations" DROP CONSTRAINT "request_for_quotations_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "suppliers" DROP CONSTRAINT "suppliers_payable_account_id_ledger_accounts_id_fkey";

-- DropForeignKey
ALTER TABLE "suppliers" DROP CONSTRAINT "suppliers_payment_terms_id_payment_terms_id_fkey";

-- DropForeignKey
ALTER TABLE "tax_rates" DROP CONSTRAINT "tax_rates_input_tax_account_id_ledger_accounts_id_fkey";

-- DropForeignKey
ALTER TABLE "voucher_entries" DROP CONSTRAINT "voucher_entries_company_id_companies_id_fkey";

-- DropForeignKey
ALTER TABLE "voucher_entries" DROP CONSTRAINT "voucher_entries_voucher_id_vouchers_id_fkey";

-- DropForeignKey
ALTER TABLE "vouchers" DROP CONSTRAINT "vouchers_company_id_companies_id_fkey";


-- CreateIndex
CREATE UNIQUE INDEX "account_groups_company_id_uniq" ON "account_groups"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_company_id_uniq" ON "bank_accounts"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "cost_centers_company_id_uniq" ON "cost_centers"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "departments_company_id_uniq" ON "departments"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "item_categories_company_id_uniq" ON "item_categories"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_accounts_company_id_uniq" ON "ledger_accounts"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_terms_company_id_uniq" ON "payment_terms"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "tax_rates_company_id_uniq" ON "tax_rates"("company_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "units_of_measure_company_id_uniq" ON "units_of_measure"("company_id", "id");

-- AddForeignKey
ALTER TABLE "account_ledger_entries" ADD CONSTRAINT "account_ledger_entries_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_company_ledger_account_fkey" FOREIGN KEY ("company_id", "ledger_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_bank_fkey" FOREIGN KEY ("company_id", "default_bank_account_id") REFERENCES "bank_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_retained_fkey" FOREIGN KEY ("company_id", "retained_earnings_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_purchase_return_fkey" FOREIGN KEY ("company_id", "default_purchase_return_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_cash_fkey" FOREIGN KEY ("company_id", "default_cash_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_purchase_fkey" FOREIGN KEY ("company_id", "default_purchase_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_payable_fkey" FOREIGN KEY ("company_id", "default_payable_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_input_tax_fkey" FOREIGN KEY ("company_id", "default_input_tax_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_accounting_settings" ADD CONSTRAINT "company_accounting_settings_company_round_off_fkey" FOREIGN KEY ("company_id", "round_off_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_financial_year_id_financial_years_id_fkey" FOREIGN KEY ("financial_year_id") REFERENCES "financial_years"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "financial_years" ADD CONSTRAINT "financial_years_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_company_group_fkey" FOREIGN KEY ("company_id", "group_id") REFERENCES "account_groups"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "voucher_entries" ADD CONSTRAINT "voucher_entries_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "voucher_entries" ADD CONSTRAINT "voucher_entries_voucher_id_vouchers_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "vouchers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "approval_instances" ADD CONSTRAINT "approval_instances_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_company_cost_center_fkey" FOREIGN KEY ("company_id", "cost_center_id") REFERENCES "cost_centers"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_company_department_fkey" FOREIGN KEY ("company_id", "department_id") REFERENCES "departments"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_company_department_fkey" FOREIGN KEY ("company_id", "department_id") REFERENCES "departments"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_company_category_fkey" FOREIGN KEY ("company_id", "category_id") REFERENCES "item_categories"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_company_purchase_account_fkey" FOREIGN KEY ("company_id", "purchase_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_company_tax_rate_fkey" FOREIGN KEY ("company_id", "tax_rate_id") REFERENCES "tax_rates"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_company_uom_fkey" FOREIGN KEY ("company_id", "uom_id") REFERENCES "units_of_measure"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_company_payable_account_fkey" FOREIGN KEY ("company_id", "payable_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_company_payment_terms_fkey" FOREIGN KEY ("company_id", "payment_terms_id") REFERENCES "payment_terms"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_company_input_tax_account_fkey" FOREIGN KEY ("company_id", "input_tax_account_id") REFERENCES "ledger_accounts"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "request_for_quotations" ADD CONSTRAINT "request_for_quotations_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "company_access_roles" ADD CONSTRAINT "company_access_roles_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partial unique index for active department names per company (case-insensitive)
CREATE UNIQUE INDEX "departments_company_name_uniq" ON "departments"("company_id", LOWER("name")) WHERE ("deleted_at" IS NULL);

-- Domain CHECK constraints for active tables
ALTER TABLE "code_configurations" ADD CONSTRAINT "code_configurations_padding_positive_chk" CHECK ("padding_length" > 0);
ALTER TABLE "code_configurations" ADD CONSTRAINT "code_configurations_start_nonneg_chk" CHECK ("start_number" >= 0);
ALTER TABLE "payment_terms" ADD CONSTRAINT "payment_terms_days_nonneg_chk" CHECK ("days" >= 0);
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_allocated_nonneg_chk" CHECK ("allocated_amount" >= 0);
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_rate_nonneg_chk" CHECK ("rate" >= 0);
ALTER TABLE "uom_conversions" ADD CONSTRAINT "uom_conversions_factor_positive_chk" CHECK ("conversion_factor" > 0);
ALTER TABLE "items" ADD CONSTRAINT "items_standard_price_nonneg_chk" CHECK ("standard_price" IS NULL OR "standard_price" >= 0);
ALTER TABLE "financial_years" ADD CONSTRAINT "financial_years_date_range_chk" CHECK ("start_date" <= "end_date");
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_date_range_chk" CHECK ("start_date" <= "end_date");
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_totals_nonneg_chk" CHECK ("total_debit" >= 0 AND "total_credit" >= 0);
ALTER TABLE "voucher_entries" ADD CONSTRAINT "voucher_entries_amounts_nonneg_chk" CHECK ("debit_amount" >= 0 AND "credit_amount" >= 0);
ALTER TABLE "voucher_entries" ADD CONSTRAINT "voucher_entries_single_side_chk" CHECK (NOT ("debit_amount" > 0 AND "credit_amount" > 0));

