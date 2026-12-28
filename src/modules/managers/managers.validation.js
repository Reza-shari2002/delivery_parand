const Joi = require("joi");
const { id } = require("../../utils/joi");

const createManagerSchema = Joi.object({
  organization_id: id,
  national_code: Joi.string().trim().pattern(/^\d{10}$/).required().messages({
    "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
    "any.required": "کد ملی الزامی است",
  }),
}).required();

module.exports = { createManagerSchema };
