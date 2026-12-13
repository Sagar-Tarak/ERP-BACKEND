-- CreateEnum
CREATE TYPE "terms_doc_type" AS ENUM ('PR', 'RFQ', 'PO', 'GRN', 'INV', 'GENERAL');

-- CreateEnum
CREATE TYPE "reason_category" AS ENUM ('cancellation', 'rejection', 'return', 'general');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "code_module" ADD VALUE 'BRANCH';
ALTER TYPE "code_module" ADD VALUE 'TERMS';
ALTER TYPE "code_module" ADD VALUE 'REASON';

-- CreateTable
CREATE TABLE "states" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gst_state_code" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gstin" TEXT,
    "address_line1" TEXT,
    "address_line2" TEXT,
    "city" TEXT,
    "state_id" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "postal_code" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hsn_codes" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "gst_rate" DECIMAL(5,2) NOT NULL,
    "cgst_rate" DECIMAL(5,2) NOT NULL,
    "sgst_rate" DECIMAL(5,2) NOT NULL,
    "igst_rate" DECIMAL(5,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "hsn_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sac_codes" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "gst_rate" DECIMAL(5,2) NOT NULL,
    "cgst_rate" DECIMAL(5,2) NOT NULL,
    "sgst_rate" DECIMAL(5,2) NOT NULL,
    "igst_rate" DECIMAL(5,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "sac_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "terms_and_conditions" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "document_type" "terms_doc_type" NOT NULL DEFAULT 'GENERAL',
    "content" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "terms_and_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reasons" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "reason_category" NOT NULL DEFAULT 'general',
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "reasons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "states_company_idx" ON "states"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "states_company_code_uniq" ON "states"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "states_company_id_uniq" ON "states"("company_id", "id");

-- CreateIndex
CREATE INDEX "branches_company_idx" ON "branches"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "branches_company_code_uniq" ON "branches"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "branches_one_default_per_company" ON "branches"("company_id") WHERE (is_default = true AND deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "branches_company_id_uniq" ON "branches"("company_id", "id");

-- CreateIndex
CREATE INDEX "hsn_codes_company_idx" ON "hsn_codes"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "hsn_codes_company_code_uniq" ON "hsn_codes"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "hsn_codes_company_id_uniq" ON "hsn_codes"("company_id", "id");

-- CreateIndex
CREATE INDEX "sac_codes_company_idx" ON "sac_codes"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "sac_codes_company_code_uniq" ON "sac_codes"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "sac_codes_company_id_uniq" ON "sac_codes"("company_id", "id");

-- CreateIndex
CREATE INDEX "terms_and_conditions_doc_type_idx" ON "terms_and_conditions"("company_id", "document_type");

-- CreateIndex
CREATE UNIQUE INDEX "terms_and_conditions_company_code_uniq" ON "terms_and_conditions"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "terms_and_conditions_company_id_uniq" ON "terms_and_conditions"("company_id", "id");

-- CreateIndex
CREATE INDEX "reasons_company_category_idx" ON "reasons"("company_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "reasons_company_code_uniq" ON "reasons"("company_id", "code") WHERE (deleted_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "reasons_company_id_uniq" ON "reasons"("company_id", "id");

-- AddForeignKey
ALTER TABLE "states" ADD CONSTRAINT "states_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_company_state_fkey" FOREIGN KEY ("company_id", "state_id") REFERENCES "states"("company_id", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "hsn_codes" ADD CONSTRAINT "hsn_codes_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sac_codes" ADD CONSTRAINT "sac_codes_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "terms_and_conditions" ADD CONSTRAINT "terms_and_conditions_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "reasons" ADD CONSTRAINT "reasons_company_id_companies_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- Partial unique indexes for active names/titles per company
CREATE UNIQUE INDEX "states_company_name_uniq" ON "states"("company_id", LOWER("name")) WHERE ("deleted_at" IS NULL);
CREATE UNIQUE INDEX "branches_company_name_uniq" ON "branches"("company_id", LOWER("name")) WHERE ("deleted_at" IS NULL);
CREATE UNIQUE INDEX "terms_and_conditions_company_title_uniq" ON "terms_and_conditions"("company_id", LOWER("title")) WHERE ("deleted_at" IS NULL);
CREATE UNIQUE INDEX "reasons_company_name_uniq" ON "reasons"("company_id", LOWER("name")) WHERE ("deleted_at" IS NULL);

-- GST rate CHECK constraints (0..100%)
ALTER TABLE "hsn_codes" ADD CONSTRAINT "hsn_codes_gst_range_chk" CHECK ("gst_rate" >= 0 AND "gst_rate" <= 100 AND "cgst_rate" >= 0 AND "sgst_rate" >= 0 AND "igst_rate" >= 0);
ALTER TABLE "sac_codes" ADD CONSTRAINT "sac_codes_gst_range_chk" CHECK ("gst_rate" >= 0 AND "gst_rate" <= 100 AND "cgst_rate" >= 0 AND "sgst_rate" >= 0 AND "igst_rate" >= 0);

