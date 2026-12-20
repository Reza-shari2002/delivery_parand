const express = require("express");
const validate = require('../../middlewares/validate');
const router = express.Router({ mergeParams: true });
const tokenVerify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp')
const requireSuperAdmin = require('../../middlewares/requireSuperAdmin');
const requireAdminStaff = require("../../middlewares/requireAdminStaff");
const validateExcelFile = require('../../middlewares/validateExcelFile');



const validation = require('./requests.validation');
const controller = require('./requests.controller');

const uploadMembersExcel = require('../../middlewares/uploadMembersExcel');


router.use(express.json());



router.post("/:id/requests/import", tokenVerify, requireSuperAdmin, validate.validate_params(validation.services_query_schema), uploadMembersExcel, validateExcelFile({ required: true }), controller.importRequestsController);

router.put("/:requestId", tokenVerify, requireAdminStaff, validate.validate_params(validation.requestsParamsSchema),validate.validate_body(validation.markAsDeliveredSchema), controller.markRequestAsDeliveredController);

router.get("/", tokenVerify, requireAdminStaff, validate.validate_params(validation.services_query_schema), validate.validate_query(validation.listRequestsQuerySchema), controller.listRequestsController);



/*
router.get(
  "/:id/members",
  validate.validate_params(validation.services_query_schema),
  validate.validate_query(validation.members_query_schema),
  controller.listMembersController
);

router.post("/:id/eligibility" , tokenVerify , ipLimiterInapp , validate.validate_params(validation.services_query_schema) , validate.validate_body(validation.eligibilitySchema) ,controller.eligibilityController  );

*/


module.exports = router;