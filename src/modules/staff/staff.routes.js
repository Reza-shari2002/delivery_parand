const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require ("../../middlewares/requireSuperAdmin");
const requireAdminStaff = require ("../../middlewares/requireAdminStaff");
const validate = require("../../middlewares/validate");
const requestsRouter = require("../../modules/requests/requests.routes");


const controller = require("./staff.controller");
const validation = require("./staff.validation");

const  router = express.Router();


router.use(express.json());

router.use("/organizations/:id/requests", requestsRouter);

router.get("/organizations" ,tokenVerify , requireAdminStaff , controller.getActiveOrganizationsController );


module.exports = router;