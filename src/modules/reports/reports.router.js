const express = require("express");
const validate = require("../../middlewares/validate");
const validation = require("./reports.validation");
const controller = require("./reports.controller");

const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const tokenVerify = require("../../middlewares/Tokenverify");
const ipLimiterInapp = require("../../middlewares/iplimiterInapp");
const productsRouter = require("../products/products.routes");

const router = express.Router();

router.use("/organizations/:id/products" ,productsRouter);


module.exports = router;