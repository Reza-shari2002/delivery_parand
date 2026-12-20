const Joi = require("joi");

// ===== PARAMS: فقط organization id =====
const organizationIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه سازمان باید عدد باشد",
    "number.positive": "شناسه سازمان نامعتبر است",
    "any.required": "شناسه سازمان الزامی است",
  }),
}).required();

// ===== PARAMS: id + productId =====
const productParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه سازمان باید عدد باشد",
    "any.required": "شناسه سازمان الزامی است",
  }),
  productId: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه محصول باید عدد باشد",
    "any.required": "شناسه محصول الزامی است",
  }),
}).required();

// ===== BODY: POST =====
const createProductSchema = Joi.object({
  product_name: Joi.string().trim().min(1).max(150).required().messages({
    "string.empty": "نام محصول نمیتواند خالی باشد",
    "string.max": "نام محصول حداکثر ۱۵۰ کاراکتر میتواند باشد",
    "any.required": "نام محصول الزامی است",
  }),
  quantity: Joi.number().integer().min(0).default(0).messages({
    "number.base": "تعداد کل باید عدد باشد",
    "number.min": "تعداد کل نمیتواند منفی باشد",
  }),
  defective_count: Joi.number().integer().min(0).default(0).messages({
    "number.base": "تعداد خرابی باید عدد باشد",
    "number.min": "تعداد خرابی نمیتواند منفی باشد",
  }),
  missing_count: Joi.number().integer().min(0).default(0).messages({
    "number.base": "تعداد مفقودی باید عدد باشد",
    "number.min": "تعداد مفقودی نمیتواند منفی باشد",
  }),
  returned_count: Joi.number().integer().min(0).default(0).messages({
    "number.base": "تعداد برگشتی باید عدد باشد",
    "number.min": "تعداد برگشتی نمیتواند منفی باشد",
  }),
})
  .required()
  .messages({
    "object.base": "دادههای محصول الزامی است",
  });

// ===== BODY: PUT =====
const updateProductSchema = Joi.object({
  defective_count: Joi.number().integer().min(0).optional().messages({
    "number.base": "تعداد خرابی باید عدد باشد",
    "number.min": "تعداد خرابی نمیتواند منفی باشد",
  }),
  missing_count: Joi.number().integer().min(0).optional().messages({
    "number.base": "تعداد مفقودی باید عدد باشد",
    "number.min": "تعداد مفقودی نمیتواند منفی باشد",
  }),
  returned_count: Joi.number().integer().min(0).optional().messages({
    "number.base": "تعداد برگشتی باید عدد باشد",
    "number.min": "تعداد برگشتی نمیتواند منفی باشد",
  }),
  quantity: Joi.number().integer().min(1).optional().messages({
    "number.base": "مقدار افزودن به تعداد کل باید عدد باشد",
    "number.min": "مقدار افزودن به تعداد کل باید حداقل ۱ باشد",
  }),
})
  .min(1)
  .required()
  .messages({
    "object.min": "حداقل یک فیلد برای بهروزرسانی الزامی است",
  });

module.exports = {
  organizationIdSchema,
  productParamsSchema,
  createProductSchema,
  updateProductSchema,
};
