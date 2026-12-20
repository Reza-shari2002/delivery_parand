const express = require("express");
const iplimiterotp = require("./middlewares/ipLimiterotp");
const checkbody_query = require("../../middlewares/checkbody&query");
const validate = require('../../middlewares/validate');
const validation = require("./auth.validation");
const controller = require("./auth.controller");
const VerifyLimiter = require("./middlewares/iplimiterVerify");
const iplimiteradmin = require("./middlewares/iplimiteradmin");
const router = express.Router();
const token_verify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp')
router.use(express.json());



router.post(
  "/send-otp",
  checkbody_query("send_otp", validation.sendOtp_shcema),
  iplimiterotp,
  controller.snedOtp_controller,
);

/*
router.post(
  "/verify-otp",
  checkbody_query("verify-otp", validation.verifyOtp_schema),
  VerifyLimiter,
  controller.verifyOtp_controller,
);
*/

router.post("/admin/login" ,
  validate.validate_body(validation.adminLoginSchema) 
, iplimiteradmin
, controller.adminLoginController
)


router.get("/me" ,token_verify,ipLimiterInapp , controller.me);
module.exports = router;
