-- CreateIndex
CREATE UNIQUE INDEX "payment_terms_one_default_per_company" ON "payment_terms"("company_id") WHERE (is_default = true AND deleted_at IS NULL);
