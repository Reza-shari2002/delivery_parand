const Joi = require("joi");
const { join } = require("node:path");

const services_query_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه  باید عدد باشد",
    "number.positive": "شناسه نامعتبر است",
    "any.required": "شناسه الزامی است",
  }),
}).required();

const create_request_schema = Joi.object({
  organization_id: Joi.number().integer().positive().required().messages({
    "any.required": "شناسه سازمان الزامی است",
    "number.base": "شناسه سازمان نامعتبر است",
  }),
  national_code: Joi.string().pattern(/^\d{10}$/).required().messages({
    "any.required": "کد ملی الزامی است",
    "string.empty": "کد ملی الزامی است",
    "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
  }),
  postal_code:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "آدرس الزامی استو",
    "string.empty": "آدرس الزامی است..",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),


  postal_code_g1:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "1آدرس الزامی است",
    "string.empty": "1آدرس الزامی است",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),

  postal_code_g2:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "2آدرس الزامی است",
    "string.empty": "2آدرس الزامی است",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),
  terms_accepted: Joi.boolean().valid(true).required().messages({
    "any.only": "پذیرش قوانین الزامی است",
    "any.required": "پذیرش قوانین الزامی است",
  }),
}).required();


const request_id_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه درخواست باید عدد باشد",
    "number.positive": "شناسه درخواست نامعتبر است",
    "any.required": "شناسه درخواست الزامی است",
  }),
}).required();


const resubmit_schema = Joi.object({

  postal_code:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "آدرس الزامی استو",
    "string.empty": "آدرس الزامی است..",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),


  postal_code_g1:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "1آدرس الزامی است",
    "string.empty": "1آدرس الزامی است",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),

  postal_code_g2:Joi.string().trim().min(2).max(500).required().messages({
    "any.required": "2آدرس الزامی است",
    "string.empty": "2آدرس الزامی است",
    "string.min": "آدرس باید حداقل ۱۰ کاراکتر باشد",
    "string.max": "آدرس بیش از حد طولانی است",
  }),
  terms_accepted: Joi.boolean().valid(true).required().messages({
    "any.only": "پذیرش قوانین الزامی است",
    "any.required": "پذیرش قوانین الزامی است",
  }),
}).required();


const request_query_schema = Joi.object({
  page: Joi.number().integer().min(1).max(300).default(1),
  limit: Joi.number().integer().min(1).max(20).default(10),
  status: Joi.string().valid("pending_review", "in_inquiry", "approved", "rejected"),
  national_code: Joi.string().pattern(/^\d{10}$/).messages({
    "string.pattern.base": "کد ملی باید ۱۰ رقم باشد",
  }),
}).required();



const staff_create_request_schema = create_request_schema.keys({
  phone: Joi.string().trim().pattern(/^09\d{9}$/).required().messages({
    "any.required": "شماره موبایل متقاضی الزامی است",
    "string.empty": "شماره موبایل متقاضی الزامی است",
    "string.pattern.base": "شماره موبایل باید به شکل 09123456789 باشد",
  }),
});


module.exports = { services_query_schema, create_request_schema ,  request_id_schema , resubmit_schema , request_query_schema ,staff_create_request_schema};
