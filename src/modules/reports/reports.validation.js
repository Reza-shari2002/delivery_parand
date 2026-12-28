const Joi = require("joi");
const { page, limit } = require("../../utils/joi");
const { isValidDateString } = require("../../utils/date");

const positive = Joi.number().integer().positive();

const dateString = Joi.string()
  .custom((value, helpers) => (isValidDateString(value) ? value : helpers.error("any.invalid")))
  .messages({ "any.invalid": "تاریخ باید به شکل YYYY-MM-DD و معتبر باشد" });

const listRequestsQuerySchema = Joi.object({
  page,
  limit,
  organization_id: positive,
  round: positive,
  is_manager: Joi.boolean(),
  service_location: Joi.string().trim().max(150),
  delivered_from: dateString,
  delivered_to: dateString,
  warehouse_id: positive,
  national_code: Joi.string().trim().pattern(/^\d{1,10}$/).messages({ "string.pattern.base": "کد ملی باید فقط رقم و حداکثر ۱۰ رقم باشد" }),
  delivered: Joi.boolean(),
}).required();

module.exports = { listRequestsQuerySchema };
