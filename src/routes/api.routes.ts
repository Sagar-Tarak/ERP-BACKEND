import { Router } from "express";
import companiesRouter from "../modules/companies/companies.routes";
import platformRouter from "../modules/platform/platform.routes";
import codeConfigurationsRouter from "../modules/code-configurations/code-configurations.routes";
import uomRouter from "../modules/masters/uom/uom.routes";
import taxesRouter from "../modules/masters/taxes/taxes.routes";
import warehousesRouter from "../modules/masters/warehouses/warehouses.routes";
import paymentTermsRouter from "../modules/masters/payment-terms/payment-terms.routes";
import departmentsRouter from "../modules/masters/departments/departments.routes";
import costCentersRouter from "../modules/masters/cost-centers/cost-centers.routes";
import budgetsRouter from "../modules/masters/budgets/budgets.routes";
import categoriesRouter from "../modules/masters/categories/categories.routes";
import itemsRouter from "../modules/masters/items/items.routes";
import suppliersRouter from "../modules/masters/suppliers/suppliers.routes";
import accountGroupsRouter from "../modules/masters/account-groups/account-groups.routes";
import ledgersRouter from "../modules/masters/ledgers/ledgers.routes";
import bankAccountsRouter from "../modules/masters/bank-accounts/bank-accounts.routes";

const apiRouter = Router();

apiRouter.use("/companies", companiesRouter);
apiRouter.use("/platform", platformRouter);
apiRouter.use("/code-configurations", codeConfigurationsRouter);
apiRouter.use("/masters/uom", uomRouter);
apiRouter.use("/masters/taxes", taxesRouter);
apiRouter.use("/masters/warehouses", warehousesRouter);
apiRouter.use("/masters/payment-terms", paymentTermsRouter);
apiRouter.use("/masters/departments", departmentsRouter);
apiRouter.use("/masters/cost-centers", costCentersRouter);
apiRouter.use("/masters/budgets", budgetsRouter);
apiRouter.use("/masters/categories", categoriesRouter);
apiRouter.use("/masters/items", itemsRouter);
apiRouter.use("/masters/suppliers", suppliersRouter);
apiRouter.use("/masters/account-groups", accountGroupsRouter);
apiRouter.use("/masters/ledgers", ledgersRouter);
apiRouter.use("/masters/bank-accounts", bankAccountsRouter);

export default apiRouter;
