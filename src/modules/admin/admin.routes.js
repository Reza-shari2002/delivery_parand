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

/*


router.use("/users" , userRouter);


router.use("/transactions" ,transactionsRouter );

router.use("/requests" , reportsRouter);

router.use("/staff-admins", staffAdminsRouter);

router.use("/calendar", calendarRouters);
*/

module.exports = router;