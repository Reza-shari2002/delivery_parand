const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_query } = require("../../middlewares/validate");
const { paginationSchema } = require("../../utils/joi");
const validation = require("./aggregate.validation");
const controller = require("./aggregate.controller");

const router = express.Router();

router.use(express.json());

router.post("/charge", tokenVerify, requireSuperAdmin, validate_body(validation.chargeSchema), controller.chargeController);
router.post("/return", tokenVerify, requireSuperAdmin, validate_body(validation.returnSchema), controller.returnController);
router.get("/deliveries", tokenVerify, requireSuperAdmin, validate_query(paginationSchema), controller.listDeliveriesController);
router.post("/deliveries", tokenVerify, requireSuperAdmin, validate_body(validation.deliverySchema), controller.deliveryController);

module.exports = router;
