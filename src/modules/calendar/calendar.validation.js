const Joi = require("joi");
const { isValidDateString, WEEKDAYS } = require("../../utils/date");

const dateString = Joi.string()
  .custom((value, helpers) => (isValidDateString(value) ? value : helpers.error("any.invalid")))
  .messages({ "any.invalid": "تاریخ باید به شکل YYYY-MM-DD و معتبر باشد" });

const range_query_schema = Joi.object({
  from: dateString,
  to: dateString,
}).required();

const capacity = Joi.number().integer().min(0).max(1000);

const update_settings_schema = Joi.object({
  from: dateString.required().messages({ "any.required": "شروع بازه الزامی است" }),
  to: dateString.required().messages({ "any.required": "پایان بازه الزامی است" }),
  default_capacity: capacity.required().messages({ "any.required": "ظرفیت پیش‌فرض الزامی است" }),
  holiday_weekdays: Joi.array().items(Joi.string().valid(...WEEKDAYS)).unique().default([]),
  holidays: Joi.array().items(dateString).unique().max(366).default([]),
  capacity_overrides: Joi.array()
    .items(Joi.object({ date: dateString.required(), capacity: capacity.required() }))
    .unique("date")
    .max(366)
    .default([]),
}).required();

module.exports = { range_query_schema, update_settings_schema };