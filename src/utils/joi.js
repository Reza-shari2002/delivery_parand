const Joi = require("joi");

const id = Joi.number().integer().positive().required().messages({
  "number.base": "شناسه باید عدد باشد",
  "number.positive": "شناسه نامعتبر است",
  "any.required": "شناسه الزامی است",
});

const count = Joi.number().integer().min(1).max(1000000);
const page = Joi.number().integer().min(1).default(1);
const limit = Joi.number().integer().min(1).max(100).default(20);

const idParamsSchema = Joi.object({ id }).required();
const paginationSchema = Joi.object({ page, limit }).required();

module.exports = { id, count, page, limit, idParamsSchema, paginationSchema };
