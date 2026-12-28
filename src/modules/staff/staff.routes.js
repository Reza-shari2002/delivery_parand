const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require ("../../middlewares/requireSuperAdmin");
const requireAdminStaff = require ("../../middlewares/requireAdminStaff");
const validate = require("../../middlewares/validate");
const requestsRouter = require("../../modules/requests/requests.routes");


const controller = require("./staff.controller");
const requestsController = require("../requests/requests.controller");
const requestsValidation = require("../requests/requests.validation");
const validation = require("./staff.validation");

const  router = express.Router();


router.use(express.json());

router.use("/organizations/:id/requests", requestsRouter);

router.post(
  "/organizations/:id/recipient-lookup",
  tokenVerify,
  requireAdminStaff,
  validate.validate_params(requestsValidation.services_query_schema),
  validate.validate_body(requestsValidation.recipientLookupSchema),
  requestsController.recipientLookupController
);

router.use("/packages", require("../packages/packages.staff.routes"));
router.use("/warehouses", require("../warehouses/warehouses.staff.routes"));
router.use("/transfers", require("../transfers/transfers.staff.routes"));

router.get("/organizations" ,tokenVerify , requireAdminStaff , controller.getActiveOrganizationsController );


module.exports = router;