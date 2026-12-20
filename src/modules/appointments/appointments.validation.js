const Joi = require("joi");
const { isValidDateString } = require("../../utils/date");

const dateString = Joi.string()
  .custom((value, helpers) => (isValidDateString(value) ? value : helpers.error("any.invalid")))
  .messages({ "any.invalid": "تاریخ باید به شکل YYYY-MM-DD و معتبر باشد" });

const available_days_query_schema = Joi.object({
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

const assign_schema = Joi.object({
  calendar_day_id: Joi.number().integer().positive().required().messages({
    "any.required": "روز مراجعه الزامی است",
    "number.base": "روز مراجعه نامعتبر است",
  }),
  time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
    .required()
    .messages({
      "any.required": "ساعت مراجعه الزامی است",
      "string.pattern.base": "ساعت باید به شکل HH:mm باشد",
    }),
}).required();

module.exports = { available_days_query_schema, request_id_schema, assign_schema };