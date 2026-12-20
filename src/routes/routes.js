const express = require('express');
//const notification_router = require('../modules/notification/notification.routes');
//const seatsRouter = require("../modules/seats/seats.routes")
//const ticketRouter = require("../modules/tickets/tickets.routes")
//const paymentRouter = require("../modules/payment/payment.routes");
//const userRouter = require("../modules/user/user.routes");
//const paymentRouter = require("../modules/payment/payment.routes");
//const filesRouter = require("../modules/files/files.router");
//const Setting = require("../modules/setting/setting.routes");
//const RefundRouter = require("../modules/refund/refund.routes");

const staffRoter = require("../modules/staff/staff.routes");
const AdminRouter = require("../modules/admin/admin.routes");
const authRouter = require('../modules/auth/auth.routes');


const router  = express.Router();




//router.use("/login", login_router);

//router.use("/third-party-insurance/forms", third_party_insurance_router);

//router.use("/notification", notification_router);

router.use("/auth"  , authRouter);

//router.use("/seats" ,seatsRouter );

//router.use("/tickets" , ticketRouter );

//router.use("/payment" ,  paymentRouter);

//router.use("/user" , userRouter);

router.use("/admin" , AdminRouter);

//router.use("/payments", paymentRouter);

//router.use("/setting" ,Setting);

//router.use("/refund" , RefundRouter);

//router.use("/files"  , filesRouter);

router.use("/staff" , staffRoter);




//router.use("/files" , filesRouter);
module.exports = router;
