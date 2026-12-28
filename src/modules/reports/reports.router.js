const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_query } = require("../../middlewares/validate");
const validation = require("./reports.validation");
const controller = require("./reports.controller");
const productsRouter = require("../products/products.routes");

const router = express.Router();

router.use("/organizations/:id/products", productsRouter);

router.get("/requests", tokenVerify, requireSuperAdmin, validate_query(validation.listRequestsQuerySchema), controller.listRequestsController);

module.exports = router;
