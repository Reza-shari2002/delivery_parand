const express = require("express");
const validate = require('../../middlewares/validate');
const router = express.Router();
const tokenVerify = require('../../middlewares/Tokenverify');
const ipLimiterInapp = require('../../middlewares/iplimiterInapp');
const uploadNationalCards = require('./middlewares/uploadNationalCards');
const validateUploadedFiles = require('./middlewares/validateUploadedFiles');
const validation = require('./facility-requset.validation');
const controller = require('./facility-requset.controller');
const requireAdminstaff = require("./middlewares/requireAdmin");

const appointmentRouter = require("../appointments/appointments.routes");

router.use(express.json());



router.post(
  "/:id/resubmit-payment",
  tokenVerify , 
  ipLimiterInapp ,
  validate.validate_params(validation.request_id_schema),
  controller.startResubmitPaymentController
);


router.post(
  "/:id/resubmit",
  tokenVerify , 
  ipLimiterInapp ,
  uploadNationalCards,
  validate.validate_params(validation.request_id_schema),
  validate.validate_body(validation.resubmit_schema),
  validateUploadedFiles(["nid_front", "nid_back" , "nid_front_g1", "nid_back_g1" , "nid_front_g2", "nid_back_g2"  , "birth_cert" , "birth_cert_g1" , "birth_cert_g2"]),
  controller.resubmitRequestController
);



router.get("/:id/print" , tokenVerify , requireAdminstaff , validate.validate_params(validation.request_id_schema), controller.printRequest )

router.get('/:id/services' , tokenVerify , ipLimiterInapp, validate.validate_params(validation.services_query_schema) , controller.getOrganizationServicesController ) ;

router.get("/all" , tokenVerify ,requireAdminstaff  ,validate.validate_query(validation.request_query_schema), controller.getAllrequestContrller )

router.post("/manual" , tokenVerify , requireAdminstaff , ipLimiterInapp , uploadNationalCards  , validate.validate_body(validation.staff_create_request_schema) ,  validateUploadedFiles(["nid_front", "nid_back" , "nid_front_g1", "nid_back_g1" , "nid_front_g2", "nid_back_g2","birth_cert" , "birth_cert_g1" , "birth_cert_g2"]) ,controller.createRequestByStaffController,)

router.get('/current'  , tokenVerify , ipLimiterInapp , controller.getCurrentRequestController);

router.get("/:id" , tokenVerify , requireAdminstaff , validate.validate_params(validation.request_id_schema), controller.requsetDetailController );






router.post(
  "/",
  tokenVerify,
  ipLimiterInapp,
  uploadNationalCards,
  validate.validate_body(validation.create_request_schema),
  validateUploadedFiles(["nid_front", "nid_back" , "nid_front_g1", "nid_back_g1" , "nid_front_g2", "nid_back_g2" , "birth_cert" , "birth_cert_g1" , "birth_cert_g2"]),
  controller.createRequestController
);




module.exports = router;