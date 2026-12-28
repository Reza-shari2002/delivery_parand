const express = require("express");
const router = express.Router();
const tokenVerify = require("../../middlewares/Tokenverify");
const requireSuperAdmin = require("../../middlewares/requireSuperAdmin");

const validate = require("../../middlewares/validate");
const controller = require("./organizations.controller");
const validation = require('./organizations.validation');




router.patch("/:id/deactivate",tokenVerify , requireSuperAdmin , validate.validate_params(validation.organizationIdSchema), controller.deactivateOrganizationController);
router.patch("/:id/activate",  tokenVerify  ,requireSuperAdmin,validate.validate_params(validation.organizationIdSchema),controller.activateOrganizationController);
router.patch("/:id/round",tokenVerify , requireSuperAdmin , validate.validate_params(validation.organizationIdSchema) , validate.validate_body(validation.changeRoundSchema) ,controller.changeRoundController);

router.patch("/:id/distribution", tokenVerify, requireSuperAdmin, validate.validate_params(validation.organizationIdSchema), validate.validate_body(validation.distributionSchema), controller.setDistributionController);

router.get("/all",tokenVerify,requireSuperAdmin , validate.validate_query(validation.listOrganizationsQuerySchema), controller.listOrganizationsController);


router.get("/:id",tokenVerify,requireSuperAdmin ,validate.validate_params(validation.organizationIdSchema),  controller.getOrganizationController);
router.put("/:id",tokenVerify , requireSuperAdmin , validate.validate_params(validation.organizationIdSchema),validate.validate_body(validation.updateOrganizationSchema), controller.updateOrganizationController);

router.post("/",tokenVerify , requireSuperAdmin , validate.validate_body(validation.createOrganizationSchema), controller.createOrganizationController);

module.exports = router;
