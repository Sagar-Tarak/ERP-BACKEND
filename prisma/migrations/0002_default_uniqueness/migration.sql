-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_one_default_per_company" ON "bank_accounts"("company_id") WHERE (is_default = true AND deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "warehouses_one_default_per_company" ON "warehouses"("company_id") WHERE (is_default = true AND deleted_at IS NULL);
