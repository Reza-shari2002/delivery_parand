const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireAdminStaff = require("../../middlewares/requireAdminStaff");
const { validate_query } = require("../../middlewares/validate");
const { paginationSchema } = require("../../utils/joi");
const controller = require("./warehouses.controller");

const router = express.Router();

router.get("/central", tokenVerify, requireAdminStaff, validate_query(paginationSchema), controller.listCentralWarehousesController);

module.exports = router;
