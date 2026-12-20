const Joi = require("joi");

const callback_query_schema = Joi.object({
  Authority: Joi.string().trim().max(100).required(),
  Status: Joi.string().valid("OK", "NOK").required(),
}).required();


const getAlltransactionsquerySchema = Joi.object({
  page: Joi.number().integer().min(1).max(1000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().max(50),
}).required();

module.exports = { callback_query_schema  , getAlltransactionsquerySchema};