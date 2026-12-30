const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const iplimiterInapp = require("../../middlewares/iplimiterInapp");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");

const organizationsRouter = require("../organizations/organizations.routes");
const requestsRouter = require("../requests/requests.routes");
const reportsRouter = require("../reports/reports.router");
//const userRouter = require('../user/user.routes');
//const transactionsRouter = require("../payment/payment.routes");
//const reportsRouter = require("../reports/reports.router");
//const staffAdminsRouter = require("../staff/staff.routes");
//const calendarRouters = require("../calendar/calendar.routes");


const router = express.Router();


router.use("/organizations", requestsRouter);

router.use("/organizations", organizationsRouter);

router.use("/reports",reportsRouter);

router.use("/requests", require("../requests/requests.admin.routes"));
router.use("/goods", require("../goods/goods.routes"));
router.use("/warehouses", require("../warehouses/warehouses.routes"));
router.use("/packages", require("../packages/packages.routes"));
router.use("/transfers", require("../transfers/transfers.routes"));
router.use("/aggregate", require("../aggregate/aggregate.routes"));
router.use("/managers", require("../managers/managers.routes"));

/*


router.use("/users" , userRouter);


router.use("/transactions" ,transactionsRouter );

router.use("/requests" , reportsRouter);

router.use("/staff-admins", staffAdminsRouter);

router.use("/calendar", calendarRouters);
*/

module.exports = router;