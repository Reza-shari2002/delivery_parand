const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_params, validate_query } = require("../../middlewares/validate");
const { idParamsSchema } = require("../../utils/joi");
const validation = require("./goods.validation");
const controller = require("./goods.controller");

const router = express.Router();

router.use(express.json());

router.post("/", tokenVerify, requireSuperAdmin, validate_body(validation.createGoodsSchema), controller.createGoodsController);
router.get("/", tokenVerify, requireSuperAdmin, validate_query(validation.listGoodsSchema), controller.listGoodsController);
router.get("/history", tokenVerify, requireSuperAdmin, validate_query(validation.listGoodsSchema), controller.listHistoryController);
router.put("/:id", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), validate_body(validation.updateGoodsSchema), controller.updateGoodsController);

module.exports = router;
