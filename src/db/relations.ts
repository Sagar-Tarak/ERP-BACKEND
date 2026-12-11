import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  // ─── Tenant & Users ────────────────────────────────────────────────────────
  companies: {
    users: r.many.companyUsers({
      from: r.companies.id,
      to: r.companyUsers.companyId,
    }),
    invitations: r.many.companyInvitations({
      from: r.companies.id,
      to: r.companyInvitations.companyId,
    }),
    subscription: r.one.subscriptions({
      from: r.companies.id,
      to: r.subscriptions.companyId,
    }),
    departments: r.many.departments({
      from: r.companies.id,
      to: r.departments.companyId,
    }),
    costCenters: r.many.costCenters({
      from: r.companies.id,
      to: r.costCenters.companyId,
    }),
    warehouses: r.many.warehouses({
      from: r.companies.id,
      to: r.warehouses.companyId,
    }),
    suppliers: r.many.suppliers({
      from: r.companies.id,
      to: r.suppliers.companyId,
    }),
    items: r.many.items({
      from: r.companies.id,
      to: r.items.companyId,
    }),
  },

  companyUsers: {
    company: r.one.companies({
      from: r.companyUsers.companyId,
      to: r.companies.id,
    }),
    user: r.one.users({
      from: r.companyUsers.userId,
      to: r.users.id,
    }),
  },

  // ─── Masters ───────────────────────────────────────────────────────────────
  departments: {
    company: r.one.companies({
      from: r.departments.companyId,
      to: r.companies.id,
    }),
    costCenters: r.many.costCenters({
      from: r.departments.id,
      to: r.costCenters.departmentId,
    }),
    budgets: r.many.budgets({
      from: r.departments.id,
      to: r.budgets.departmentId,
    }),
  },

  costCenters: {
    department: r.one.departments({
      from: r.costCenters.departmentId,
      to: r.departments.id,
    }),
    budgets: r.many.budgets({
      from: r.costCenters.id,
      to: r.budgets.costCenterId,
    }),
  },

  items: {
    category: r.one.itemCategories({
      from: r.items.categoryId,
      to: r.itemCategories.id,
    }),
    uom: r.one.unitsOfMeasure({
      from: r.items.uomId,
      to: r.unitsOfMeasure.id,
    }),
    taxRate: r.one.taxRates({
      from: r.items.taxRateId,
      to: r.taxRates.id,
    }),
    taxGroup: r.one.taxGroups({
      from: r.items.taxGroupId,
      to: r.taxGroups.id,
    }),
    supplierItems: r.many.supplierItems({
      from: r.items.id,
      to: r.supplierItems.itemId,
    }),
  },

  suppliers: {
    paymentTerm: r.one.paymentTerms({
      from: r.suppliers.paymentTermsId,
      to: r.paymentTerms.id,
    }),
    contacts: r.many.supplierContacts({
      from: r.suppliers.id,
      to: r.supplierContacts.supplierId,
    }),
    addresses: r.many.supplierAddresses({
      from: r.suppliers.id,
      to: r.supplierAddresses.supplierId,
    }),
    supplierItems: r.many.supplierItems({
      from: r.suppliers.id,
      to: r.supplierItems.supplierId,
    }),
  },

  // ─── Purchase Workflow ─────────────────────────────────────────────────────
  purchaseRequests: {
    requester: r.one.users({
      from: r.purchaseRequests.requestedBy,
      to: r.users.id,
    }),
    department: r.one.departments({
      from: r.purchaseRequests.departmentId,
      to: r.departments.id,
    }),
    costCenter: r.one.costCenters({
      from: r.purchaseRequests.costCenterId,
      to: r.costCenters.id,
    }),
    items: r.many.purchaseRequestItems({
      from: r.purchaseRequests.id,
      to: r.purchaseRequestItems.prId,
    }),
  },

  purchaseRequestItems: {
    pr: r.one.purchaseRequests({
      from: r.purchaseRequestItems.prId,
      to: r.purchaseRequests.id,
    }),
    item: r.one.items({
      from: r.purchaseRequestItems.itemId,
      to: r.items.id,
    }),
    uom: r.one.unitsOfMeasure({
      from: r.purchaseRequestItems.uomId,
      to: r.unitsOfMeasure.id,
    }),
  },

  requestForQuotations: {
    pr: r.one.purchaseRequests({
      from: r.requestForQuotations.prId,
      to: r.purchaseRequests.id,
    }),
    vendors: r.many.rfqVendors({
      from: r.requestForQuotations.id,
      to: r.rfqVendors.rfqId,
    }),
    items: r.many.rfqItems({
      from: r.requestForQuotations.id,
      to: r.rfqItems.rfqId,
    }),
    quotations: r.many.vendorQuotations({
      from: r.requestForQuotations.id,
      to: r.vendorQuotations.rfqId,
    }),
  },

  vendorQuotations: {
    rfq: r.one.requestForQuotations({
      from: r.vendorQuotations.rfqId,
      to: r.requestForQuotations.id,
    }),
    supplier: r.one.suppliers({
      from: r.vendorQuotations.supplierId,
      to: r.suppliers.id,
    }),
    items: r.many.vendorQuotationItems({
      from: r.vendorQuotations.id,
      to: r.vendorQuotationItems.quotationId,
    }),
  },

  purchaseOrders: {
    supplier: r.one.suppliers({
      from: r.purchaseOrders.supplierId,
      to: r.suppliers.id,
    }),
    warehouse: r.one.warehouses({
      from: r.purchaseOrders.warehouseId,
      to: r.warehouses.id,
    }),
    pr: r.one.purchaseRequests({
      from: r.purchaseOrders.prId,
      to: r.purchaseRequests.id,
    }),
    quotation: r.one.vendorQuotations({
      from: r.purchaseOrders.quotationId,
      to: r.vendorQuotations.id,
    }),
    items: r.many.purchaseOrderItems({
      from: r.purchaseOrders.id,
      to: r.purchaseOrderItems.poId,
    }),
    amendments: r.many.poAmendments({
      from: r.purchaseOrders.id,
      to: r.poAmendments.poId,
    }),
    grns: r.many.goodsReceiptNotes({
      from: r.purchaseOrders.id,
      to: r.goodsReceiptNotes.poId,
    }),
    invoices: r.many.purchaseInvoices({
      from: r.purchaseOrders.id,
      to: r.purchaseInvoices.poId,
    }),
  },

  purchaseOrderItems: {
    po: r.one.purchaseOrders({
      from: r.purchaseOrderItems.poId,
      to: r.purchaseOrders.id,
    }),
    item: r.one.items({
      from: r.purchaseOrderItems.itemId,
      to: r.items.id,
    }),
    uom: r.one.unitsOfMeasure({
      from: r.purchaseOrderItems.uomId,
      to: r.unitsOfMeasure.id,
    }),
  },

  goodsReceiptNotes: {
    po: r.one.purchaseOrders({
      from: r.goodsReceiptNotes.poId,
      to: r.purchaseOrders.id,
    }),
    supplier: r.one.suppliers({
      from: r.goodsReceiptNotes.supplierId,
      to: r.suppliers.id,
    }),
    warehouse: r.one.warehouses({
      from: r.goodsReceiptNotes.warehouseId,
      to: r.warehouses.id,
    }),
    items: r.many.grnItems({
      from: r.goodsReceiptNotes.id,
      to: r.grnItems.grnId,
    }),
  },

  purchaseInvoices: {
    supplier: r.one.suppliers({
      from: r.purchaseInvoices.supplierId,
      to: r.suppliers.id,
    }),
    po: r.one.purchaseOrders({
      from: r.purchaseInvoices.poId,
      to: r.purchaseOrders.id,
    }),
    grn: r.one.goodsReceiptNotes({
      from: r.purchaseInvoices.grnId,
      to: r.goodsReceiptNotes.id,
    }),
    items: r.many.purchaseInvoiceItems({
      from: r.purchaseInvoices.id,
      to: r.purchaseInvoiceItems.invoiceId,
    }),
    payments: r.many.payments({
      from: r.purchaseInvoices.id,
      to: r.payments.invoiceId,
    }),
  },

  payments: {
    invoice: r.one.purchaseInvoices({
      from: r.payments.invoiceId,
      to: r.purchaseInvoices.id,
    }),
    supplier: r.one.suppliers({
      from: r.payments.supplierId,
      to: r.suppliers.id,
    }),
  },

  purchaseReturns: {
    supplier: r.one.suppliers({
      from: r.purchaseReturns.supplierId,
      to: r.suppliers.id,
    }),
    po: r.one.purchaseOrders({
      from: r.purchaseReturns.poId,
      to: r.purchaseOrders.id,
    }),
    grn: r.one.goodsReceiptNotes({
      from: r.purchaseReturns.grnId,
      to: r.goodsReceiptNotes.id,
    }),
    invoice: r.one.purchaseInvoices({
      from: r.purchaseReturns.invoiceId,
      to: r.purchaseInvoices.id,
    }),
    items: r.many.purchaseReturnItems({
      from: r.purchaseReturns.id,
      to: r.purchaseReturnItems.returnId,
    }),
  },

  // ─── Approvals ─────────────────────────────────────────────────────────────
  approvalTemplates: {
    steps: r.many.approvalTemplateSteps({
      from: r.approvalTemplates.id,
      to: r.approvalTemplateSteps.templateId,
    }),
  },

  approvalTemplateSteps: {
    template: r.one.approvalTemplates({
      from: r.approvalTemplateSteps.templateId,
      to: r.approvalTemplates.id,
    }),
    approvers: r.many.approvalStepApprovers({
      from: r.approvalTemplateSteps.id,
      to: r.approvalStepApprovers.stepId,
    }),
  },

  approvalInstances: {
    template: r.one.approvalTemplates({
      from: r.approvalInstances.templateId,
      to: r.approvalTemplates.id,
    }),
    steps: r.many.approvalInstanceSteps({
      from: r.approvalInstances.id,
      to: r.approvalInstanceSteps.instanceId,
    }),
    actions: r.many.approvalActions({
      from: r.approvalInstances.id,
      to: r.approvalActions.instanceId,
    }),
  },

  // ─── Accounting ────────────────────────────────────────────────────────────
  accountGroups: {
    parent: r.one.accountGroups({
      from: r.accountGroups.parentId,
      to: r.accountGroups.id,
    }),
    accounts: r.many.ledgerAccounts({
      from: r.accountGroups.id,
      to: r.ledgerAccounts.groupId,
    }),
  },

  ledgerAccounts: {
    group: r.one.accountGroups({
      from: r.ledgerAccounts.groupId,
      to: r.accountGroups.id,
    }),
  },

  bankAccounts: {
    ledgerAccount: r.one.ledgerAccounts({
      from: r.bankAccounts.ledgerAccountId,
      to: r.ledgerAccounts.id,
    }),
  },

  companyAccountingSettings: {
    company: r.one.companies({
      from: r.companyAccountingSettings.companyId,
      to: r.companies.id,
    }),
  },

  financialYears: {
    periods: r.many.financialPeriods({
      from: r.financialYears.id,
      to: r.financialPeriods.financialYearId,
    }),
  },

  vouchers: {
    entries: r.many.voucherEntries({
      from: r.vouchers.id,
      to: r.voucherEntries.voucherId,
    }),
    ledgerEntries: r.many.accountLedgerEntries({
      from: r.vouchers.id,
      to: r.accountLedgerEntries.voucherId,
    }),
  },

  voucherEntries: {
    voucher: r.one.vouchers({
      from: r.voucherEntries.voucherId,
      to: r.vouchers.id,
    }),
    ledgerAccount: r.one.ledgerAccounts({
      from: r.voucherEntries.ledgerAccountId,
      to: r.ledgerAccounts.id,
    }),
  },
}));
