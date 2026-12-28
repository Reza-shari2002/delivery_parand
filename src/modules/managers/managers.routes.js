const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_query } = require("../../middlewares/validate");
const { paginationSchema } = require("../../utils/joi");
const validation = require("./managers.validation");
const controller = require("./managers.controller");

const router = express.Router();

router.use(express.json());

router.post("/", tokenVerify, requireSuperAdmin, validate_body(validation.createManagerSchema), controller.createManagerController);
router.get("/", tokenVerify, requireSuperAdmin, validate_query(paginationSchema), controller.listManagersController);

module.exports = router;
