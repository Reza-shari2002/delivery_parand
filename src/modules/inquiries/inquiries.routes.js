const express = require("express");
const validate = require('../../middlewares/validate');
const router = express.Router();
const tokenVerify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp');
const requireAdminstaff = require("../../middlewares/requireAdminStaff")


const validation = require('./inquiries.validation');
const controller = require('./inquiries.controller');



router.use(express.json());




router.post("/:id/inquiry/start" , tokenVerify , requireAdminstaff , validate.validate_params(validation.request_id_schema)  , controller.startInquiryController);

router.post(
  "/:id/inquiry/finish",
  tokenVerify , requireAdminstaff , 
  validate.validate_params(validation.request_id_schema),controller.finishInquiryController
);


router.put("/:id/inquiry" , tokenVerify  , requireAdminstaff , validate.validate_params(validation.request_id_schema), validate.validate_body(validation.inquiry_schema),controller.saveInquiryController)

router.get("/on" , tokenVerify , requireAdminstaff ,controller.getStaffRemindersController);



module.exports = router;