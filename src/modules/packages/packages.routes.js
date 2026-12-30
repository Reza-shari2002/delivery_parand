const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");
const { validate_body, validate_params, validate_query } = require("../../middlewares/validate");
const { idParamsSchema, paginationSchema } = require("../../utils/joi");
const validation = require("./packages.validation");
const controller = require("./packages.controller");

const router = express.Router();

router.use(express.json());

router.post("/", tokenVerify, requireSuperAdmin, validate_body(validation.createPackageSchema), controller.createPackageController);
router.get("/", tokenVerify, requireSuperAdmin, validate_query(paginationSchema), controller.listPackagesController);
router.get("/by-organization/:id", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), validate_query(paginationSchema), controller.organizationPackageController);
router.get("/:id", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), controller.getPackageController);
router.post("/:id/increase", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), validate_body(validation.increaseSchema), controller.increasePackageController);
router.put("/:id", tokenVerify, requireSuperAdmin, validate_params(idParamsSchema), validate_body(validation.packageSchema), controller.repackController);

module.exports = router;
