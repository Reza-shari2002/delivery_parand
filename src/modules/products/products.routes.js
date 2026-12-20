const express = require("express");
// mergeParams برای دسترسی به param :id از route والد
const router = express.Router({ mergeParams: true });

const controller = require("./products.controller");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_params } = require("../../middlewares/validate");

const {
  organizationIdSchema,
  productParamsSchema,
  createProductSchema,
  updateProductSchema,
} = require("./products.validation");

router.use(express.json());

router.use(tokenVerify, requireSuperAdmin);

// GET  /admin/reports/organizations/:id/products
router.get(
  "/",
  validate_params(organizationIdSchema),
  controller.listProductsController
);

// POST /admin/reports/organizations/:id/products
router.post(
  "/",
  validate_params(organizationIdSchema),
  validate_body(createProductSchema),
  controller.createProductController
);

// PUT  /admin/reports/organizations/:id/products/:productId
router.put(
  "/:productId",
  validate_params(productParamsSchema),
  validate_body(updateProductSchema),
  controller.updateProductController
);

module.exports = router;
