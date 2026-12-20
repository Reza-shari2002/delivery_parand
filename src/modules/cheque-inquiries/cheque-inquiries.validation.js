const Joi = require("joi");
const { isValidNationalCode } = require("../../utils/nationalCode");

const request_id_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه درخواست باید عدد باشد",
    "number.positive": "شناسه درخواست نامعتبر است",
    "any.required": "شناسه درخواست الزامی است",
  }),
}).required();

const submit_schema = Joi.object({
  national_code: Joi.string()
    .trim()
    .pattern(/^\d{10}$/)
    .custom((value, helpers) => (isValidNationalCode(value) ? value : helpers.error("any.invalid")))
    .required()
    .messages({
      "any.required": "کد ملی الزامی است",
      "string.empty": "کد ملی الزامی است",
      "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
      "any.invalid": "کد ملی نامعتبر است",
    }),
  terms_accepted: Joi.boolean().valid(true).required().messages({
    "any.only": "پذیرش قوانین الزامی است",
    "any.required": "پذیرش قوانین الزامی است",
  }),
}).required();

const callback_query_schema = Joi.object({
  Authority: Joi.string().trim().max(100).required(),
  Status: Joi.string().valid("OK", "NOK").required(),
}).required();

module.exports = { request_id_schema, submit_schema, callback_query_schema };