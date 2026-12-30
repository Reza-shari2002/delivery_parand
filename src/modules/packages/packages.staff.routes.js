const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireAdminStaff = require("../../middlewares/requireAdminStaff");
const { validate_params, validate_query } = require("../../middlewares/validate");
const { idParamsSchema, paginationSchema } = require("../../utils/joi");
const controller = require("./packages.controller");

const router = express.Router();

router.get("/", tokenVerify, requireAdminStaff, validate_query(paginationSchema), controller.listPackagesController);
router.get("/my-stock/:id", tokenVerify, requireAdminStaff, validate_params(idParamsSchema), controller.myStockController);
router.get("/:id", tokenVerify, requireAdminStaff, validate_params(idParamsSchema), controller.getPackageController);

module.exports = router;
