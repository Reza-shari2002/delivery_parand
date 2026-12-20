const express = require("express");
const validate = require('../../middlewares/validate');
const router = express.Router();
const tokenVerify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp');
const requireAdminstaff = require("../../middlewares/requireAdminStaff");


const controller = require('./appointmenst.controller');
const validation = require('./appointments.validation');


router.use(express.json());

router.post("/:id/appointment" , tokenVerify , requireAdminstaff, validate.validate_body(validation.assign_schema) , controller.assignAppointmentController);



module.exports = router;