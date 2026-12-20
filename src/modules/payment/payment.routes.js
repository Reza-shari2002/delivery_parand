const express = require("express");
const ipLimiterInapp = require("../../middlewares/iplimiterInapp");
const tokenVerify = require("../../middlewares/Tokenverify");
const validate = require('../../middlewares/validate');
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");


const controller = require("./payment.controller");
const validation = require("./payment.validation");

const router = express.Router();

router.get("/zarinpal/callback", controller.zarinpalCallbackController);

router.get("/" , tokenVerify , requireSuperAdmin  , validate.validate_query(validation.getAlltransactionsquerySchema) , controller.listTransactionsController );

module.exports = router;