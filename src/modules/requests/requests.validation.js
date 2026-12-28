const Joi = require("joi");


const services_query_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه  باید عدد باشد",
    "number.positive": "شناسه نامعتبر است",
    "any.required": "شناسه الزامی است",
  }),
}).required();



const eligibilitySchema = Joi.object({
  national_code: Joi.string()
    .pattern(/^\d{10}$/)
    .required()
    .messages({
      "string.empty": "کد ملی الزامی است",
      "any.required": "کد ملی الزامی است",
      "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
    }),
}).required();


const members_query_schema = Joi.object({
  page: Joi.number().integer().min(1).max(1000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().max(50),
}).required();



const requestsParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه  باید عدد باشد",
    "any.required": "شناسه الزامی است",
  }),
  requestId: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه باید عدد باشد",
    "any.required": "شناسه  الزامی است",
  }),
}).required();


const listRequestsQuerySchema = Joi.object({
  search: Joi.string().trim().allow("").optional().messages({
    "string.base": "متن جستجو باید رشته باشد",
  }),
  page: Joi.number().integer().min(1).default(1).messages({
    "number.base": "شماره صفحه باید عدد باشد",
    "number.min": "شماره صفحه باید حداقل ۱ باشد",
  }),
  limit: Joi.number().integer().min(1).max(100).default(20).messages({
    "number.base": "تعداد نتایج باید عدد باشد",
    "number.min": "تعداد نتایج باید حداقل ۱ باشد",
    "number.max": "تعداد نتایج حداکثر ۱۰۰ مجاز است",
  }),
}).optional();





const markAsDeliveredSchema = Joi.object({
  delivery_type: Joi.string()
    .valid("in_person", "door_to_door")
    .required()
    .messages({
      "string.base": "نوع تحویل باید متن باشد",
      "any.only": "نوع تحویل باید 'in_person' یا 'door_to_door' باشد",
      "any.required": "نوع تحویل الزامی است",
    }),
  recipient_national_code: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .optional()
    .allow(null, "")
    .messages({
      "string.base": "کد ملی دریافت‌کننده باید متن باشد",
      "string.pattern.base": "کد ملی دریافت‌کننده باید ۱۰ رقم باشد",
    }),
  recipient_fullname: Joi.string().trim().max(200).optional().allow(null, "").messages({
    "string.base": "نام دریافت‌کننده باید متن باشد",
    "string.max": "نام دریافت‌کننده نباید بیشتر از ۲۰۰ کاراکتر باشد",
  }),
  address: Joi.string().max(500).optional().allow(null, "").messages({
    "string.base": "آدرس باید متن باشد",
    "string.max": "آدرس نباید بیشتر از ۵۰۰ کاراکتر باشد",
  }),
  region: Joi.string().max(100).optional().allow(null, "").messages({
    "string.base": "منطقه باید متن باشد",
    "string.max": "منطقه نباید بیشتر از ۱۰۰ کاراکتر باشد",
  }),
});


module.exports = {
  recipientLookupSchema: eligibilitySchema,
  eligibilitySchema, services_query_schema, members_query_schema, requestsParamsSchema, listRequestsQuerySchema, markAsDeliveredSchema
};

