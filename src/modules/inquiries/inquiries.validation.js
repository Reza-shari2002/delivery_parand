const Joi = require("joi");

const request_id_schema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "شناسه درخواست باید عدد باشد",
    "number.positive": "شناسه درخواست نامعتبر است",
    "any.required": "شناسه درخواست الزامی است",
  }),
}).required();




const requiredWhenRejected = (schema, message) =>
  schema.when("is_approved", {
    is: false,
    then: Joi.required().messages({ "any.required": message }),
    otherwise: Joi.forbidden(),
  });

const item_schema = Joi.object({
  party: Joi.string().valid("borrower", "guarantor1", "guarantor2").required(),
  item_type: Joi.string().valid("cheque", "facility").required(),
  is_approved: Joi.boolean().required(),
  bank_name: requiredWhenRejected(Joi.string().trim().max(60), "نام بانک برای مورد تاییدنشده الزامی است"),
  amount: requiredWhenRejected(Joi.number().integer().min(1).max(Number.MAX_SAFE_INTEGER), "مبلغ برای مورد تاییدنشده الزامی است"),
  quantity: requiredWhenRejected(Joi.number().integer().min(1).max(1000), "تعداد برای مورد تاییدنشده الزامی است"),
});

const inquiry_schema = Joi.object({
  items: Joi.array()
    .items(item_schema)
    .length(6)
    .unique((a, b) => a.party === b.party && a.item_type === b.item_type)
    .required()
    .messages({
      "array.length": "فرم استعلام باید دقیقاً شامل ۶ ردیف باشد",
      "array.unique": "ردیف تکراری در فرم استعلام وجود دارد",
      "any.required": "ردیف‌های فرم استعلام الزامی است",
    }),
}).required();

module.exports.inquiry_schema = inquiry_schema;

module.exports.request_id_schema = request_id_schema;