const Joi = require("joi");

const file_id_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه فایل باید عدد باشد",
    "number.positive": "شناسه فایل نامعتبر است",
    "any.required": "شناسه فایل الزامی است",
  }),
}).required();

module.exports = { file_id_schema };