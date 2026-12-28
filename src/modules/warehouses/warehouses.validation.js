const Joi = require("joi");
const { page, limit } = require("../../utils/joi");

const password = Joi.string().min(8).max(72).messages({
  "string.min": "رمز عبور حداقل ۸ کاراکتر است",
  "any.required": "رمز عبور الزامی است",
});

const createWarehouseSchema = Joi.object({
  name: Joi.string().trim().min(1).max(150).required(),
  province: Joi.string().trim().min(1).max(100).required(),
  type: Joi.string().valid("central", "normal", "aggregate", "consignment").required(),
  username: Joi.string().trim().min(3).max(50).required(),
  password: password.required(),
}).required();

const updateWarehouseSchema = Joi.object({
  password: password.optional(),
  type: Joi.string().valid("central", "normal").optional(),
})
  .min(1)
  .required()
  .messages({ "object.min": "حداقل یکی از password یا type الزامی است" });

const warehouseDetailQuerySchema = Joi.object({
  stock_page: page,
  stock_limit: limit,
  charge_page: page,
  charge_limit: limit,
  history_page: page,
  history_limit: limit,
}).required();

module.exports = { createWarehouseSchema, updateWarehouseSchema, warehouseDetailQuerySchema };
