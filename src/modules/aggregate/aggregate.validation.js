const Joi = require("joi");
const { id, count } = require("../../utils/joi");

const chargeSchema = Joi.object({ source_warehouse_id: id, package_id: id, quantity: count.required() }).required();

const returnSchema = Joi.object({ destination_warehouse_id: id, package_id: id, quantity: count.required() }).required();

const deliverySchema = Joi.object({
  first_name: Joi.string().trim().min(1).max(100).required(),
  last_name: Joi.string().trim().min(1).max(100).required(),
  phone: Joi.string().pattern(/^09\d{9}$/).required().messages({ "string.pattern.base": "شماره موبایل نامعتبر است" }),
  national_code: Joi.string().pattern(/^\d{10}$/).required().messages({ "string.pattern.base": "کد ملی باید ۱۰ رقم باشد" }),
  quantity: count.required(),
  package_id: id,
}).required();

module.exports = { chargeSchema, returnSchema, deliverySchema };
