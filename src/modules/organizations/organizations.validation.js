const Joi = require("joi");

// ===== PARAMS =====
const organizationIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه سازمان باید عدد باشد",
    "number.positive": "شناسه سازمان نامعتبر است",
    "any.required": "شناسه سازمان الزامی است",
  }),
}).required();

// ===== QUERY =====
const listOrganizationsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).max(1000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
  isActive: Joi.string().valid("true", "false").optional().messages({
    "any.only": "وضعیت باید true یا false باشد",
  }),
  region: Joi.string().trim().max(100).optional(),
}).required();

// ===== BODY: POST =====
const createOrganizationSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "نام سازمان نمیتواند خالی باشد",
    "string.max": "نام سازمان حداکثر ۱۰۰ کاراکتر میتواند باشد",
    "any.required": "نام سازمان الزامی است",
  }),
  region: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "منطقه نمیتواند خالی باشد",
    "string.max": "منطقه حداکثر ۱۰۰ کاراکتر میتواند باشد",
    "any.required": "منطقه الزامی است",
  }),
  current_round: Joi.number().integer().positive().default(1).optional().messages({
    "number.base": "دور باید عدد باشد",
    "number.positive": "دور باید عددی مثبت باشد",
  }),
}).required();

// ===== BODY: PUT =====
const updateOrganizationSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).optional().messages({
    "string.empty": "نام سازمان نمیتواند خالی باشد",
    "string.max": "نام سازمان حداکثر ۱۰۰ کاراکتر میتواند باشد",
  }),
  region: Joi.string().trim().min(1).max(100).optional().messages({
    "string.empty": "منطقه نمیتواند خالی باشد",
    "string.max": "منطقه حداکثر ۱۰۰ کاراکتر میتواند باشد",
  }),
})
  .min(1)
  .required()
  .messages({
    "object.min": "حداقل یک فیلد برای بهروزرسانی الزامی است",
  });

// ===== BODY: PATCH تغییر دور =====
const changeRoundSchema = Joi.object({
  mode: Joi.string().valid("increment").optional().messages({
    "any.only": "mode باید increment باشد",
  }),
  increment: Joi.boolean().optional(),
  current_round: Joi.number().integer().min(1).optional().messages({
    "number.base": "شماره دور باید عدد باشد",
    "number.min": "شماره دور باید حداقل ۱ باشد",
  }),
})
  .or("mode", "increment", "current_round")
  .required()
  .messages({
    "object.missing": "حداقل یکی از mode یا current_round الزامی است",
  });

const distributionSchema = Joi.object({ started: Joi.boolean().valid(true).required() }).required();

module.exports = {
  distributionSchema,
  organizationIdSchema,
  listOrganizationsQuerySchema,
  createOrganizationSchema,
  updateOrganizationSchema,
  changeRoundSchema,
};
