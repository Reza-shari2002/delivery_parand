const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_params, validate_query } = require("../../middlewares/validate");
const { idParamsSchema, paginationSchema } = require("../../utils/joi");
const validation = require("./transfers.validation");
const controller = require("./transfers.controller");

const router = express.Router();

router.use(express.json());

router.post("/", tokenVerify, requireSuperAdmin, validate_body(validation.adminCreateSchema), controller.adminCreateController);
router.get("/incoming", tokenVerify, requireSuperAdmin, validate_query(paginationSchema), controller.adminIncomingController);
router.get("/outgoing", tokenVerify, requireSuperAdmin, validate_query(paginationSchema), controller.adminOutgoingController);
router.put("/:id", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), validate_body(validation.respondSchema), controller.adminRespondController);

module.exports = router;
