const express = require("express");
const validate = require('../../middlewares/validate');
const router = express.Router();
const tokenVerify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp');
const requireAdminstaff = require("../../middlewares/requireAdminStaff");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");

const validation = require('./calendar.validation');
const controller = require('./calendar.controller');
const controllerAppointment = require("../appointments/appointmenst.controller");
const validationAppointment = require("../appointments/appointments.validation");



router.use(express.json());

router.get("/available-days" , tokenVerify , requireAdminstaff , validate.validate_query(validationAppointment.available_days_query_schema) , controllerAppointment.getAvailableDaysController);



router.get(
  "/settings",
  tokenVerify , 
  requireSuperAdmin , 
  validate.validate_query(validation.range_query_schema),
  controller.getSettingsController
);


router.put(
  "/settings",
  tokenVerify , 
  requireSuperAdmin ,
  validate.validate_body(validation.update_settings_schema),
  controller.updateSettingsController
);

/*
router.get(
  "/usage",
  tokenVerify , 
  requireSuperAdmin ,
  validate.validate_query(validation.range_query_schema),
  controller.getUsageController
);
*/


module.exports = router;

