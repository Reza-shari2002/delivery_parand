const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireAdminStaff = require("../../middlewares/requireAdminStaff");
const { validate_body, validate_params, validate_query } = require("../../middlewares/validate");
const { idParamsSchema, paginationSchema } = require("../../utils/joi");
const validation = require("./transfers.validation");
const controller = require("./transfers.controller");

const router = express.Router();

router.post("/", tokenVerify, requireAdminStaff, validate_body(validation.staffCreateSchema), controller.staffCreateController);
router.get("/incoming", tokenVerify, requireAdminStaff, validate_query(paginationSchema), controller.staffIncomingController);
router.get("/outgoing", tokenVerify, requireAdminStaff, validate_query(paginationSchema), controller.staffOutgoingController);
router.put("/:id", tokenVerify, requireAdminStaff, validate_params(idParamsSchema), validate_body(validation.respondSchema), controller.staffRespondController);

module.exports = router;
