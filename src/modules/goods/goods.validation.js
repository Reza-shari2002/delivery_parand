const Joi = require("joi");

const quantity = Joi.number().integer().min(0).max(100000000).required().messages({
  "number.base": "تعداد باید عدد باشد",
  "number.min": "تعداد نمی‌تواند منفی باشد",
  "any.required": "تعداد الزامی است",
});

const createGoodsSchema = Joi.object({
  name: Joi.string().trim().min(1).max(150).required().messages({
    "string.empty": "نام کالا نمی‌تواند خالی باشد",
    "any.required": "نام کالا الزامی است",
  }),
  quantity,
}).required();

const updateGoodsSchema = Joi.object({ quantity }).required();

module.exports = { createGoodsSchema, updateGoodsSchema };
