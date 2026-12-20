const Joi = require("joi");
const { isValidDateString } = require("../../utils/date");

const dateString = Joi.string()
  .custom((value, helpers) => (isValidDateString(value) ? value : helpers.error("any.invalid")))
  .messages({ "any.invalid": "تاریخ باید به شکل YYYY-MM-DD و معتبر باشد" });

const list_requests_query_schema = Joi.object({
  page: Joi.number().integer().min(1).max(1000).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
  organization_id: Joi.number().integer().positive(),
  national_code: Joi.string().pattern(/^\d{10}$/).messages({
    "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
  }),
  status: Joi.string().valid("pending_review", "in_inquiry", "approved", "rejected"),
  assigned_admin_id: Joi.number().integer().positive(),
  inquiry_finished: Joi.boolean(),
  from: dateString,
  to: dateString,
}).required();

const request_id_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه درخواست باید عدد باشد",
    "number.positive": "شناسه درخواست نامعتبر است",
    "any.required": "شناسه درخواست الزامی است",
  }),
}).required();

module.exports = { list_requests_query_schema, request_id_schema };