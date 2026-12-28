const Joi = require("joi");
const { id, count } = require("../../utils/joi");

const adminCreateSchema = Joi.object({
  source_warehouse_id: id,
  destination_warehouse_id: id,
  package_id: id,
  quantity: count.required(),
}).required();

// گزارش خرابی اختیاری است ولی متن و تعداد باید با هم باشند
const staffCreateSchema = Joi.object({
  destination_warehouse_id: id,
  package_id: id,
  quantity: count.required(),
  damaged_quantity: count.optional(),
  damage_report: Joi.string().trim().min(1).max(2000).optional(),
})
  .and("damaged_quantity", "damage_report")
  .required()
  .messages({ "object.and": "تعداد خرابی و متن گزارش باید با هم ارسال شوند" });

const respondSchema = Joi.object({ accepted: Joi.boolean().required() }).required();

module.exports = { adminCreateSchema, staffCreateSchema, respondSchema };
