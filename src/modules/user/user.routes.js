const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const iplimiterInapp = require("../../middlewares/iplimiterInapp");
const validation = require("./user.validation");
const controller = require("./user.controller");
const validate = require('../../middlewares/validate');

const facility_requestsRouter = require('../facility-requset/facility-requset.routes');
const organizationsRouter = require("../organizations/organizations.routes");
const organizationmemberssRouter = require('../org-members/org-members.routes');
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const router = express.Router();

router.use(express.json());


router.use('/organizations' , organizationsRouter);
router.use('/organizations' , facility_requestsRouter);
router.use('/organizations', organizationmemberssRouter);


router.use("/facility-requests", facility_requestsRouter);

router.use("/"  , tokenVerify , requireSuperAdmin , validate.validate_query(validation.getAllueserquerySchema) , controller.listusersController  )

module.exports = router;

