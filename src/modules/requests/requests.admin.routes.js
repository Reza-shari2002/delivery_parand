const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body } = require("../../middlewares/validate");
const validation = require("./requests.validation");
const controller = require("./requests.controller");

const router = express.Router();

router.use(express.json());

router.post("/", tokenVerify, requireSuperAdmin, validate_body(validation.manualRequestSchema), controller.addManualController);
router.put("/receive", tokenVerify, requireSuperAdmin, validate_body(validation.disableReceiveSchema), controller.disableReceiveController);

module.exports = router;
