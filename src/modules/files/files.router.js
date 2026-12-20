const express = require("express");
const tokenVerify = require("../../middlewares/Tokenverify");
const iplimiterInapp = require("../../middlewares/iplimiterInapp");
const validate = require("../../middlewares/validate");

const validation = require("./files.validation");
const controller = require("./files.controller");


const router = express.Router();

// بیرون از گروه نقش‌هاست؛ سه نقش مجاز است و دسترسی در Service بررسی می‌شود
router.get(
  "/:id",
  tokenVerify,
  iplimiterInapp,
  validate.validate_params(validation.file_id_schema),
  controller.serveFileController
);

module.exports = router;