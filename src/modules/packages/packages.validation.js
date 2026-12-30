const Joi = require("joi");
const { id, count } = require("../../utils/joi");

const packageSchema = Joi.object({
  name: Joi.string().trim().min(1).max(150).required(),
  organization_id: id,
  warehouse_id: id,
  pack_count: count.required(),
  items: Joi.array()
    .items(Joi.object({ goods_id: id, quantity: count.required() }))
    .min(1)
    .max(100)
    .unique("goods_id")
    .required()
    .messages({ "array.unique": "یک کالا دو بار در اقلام آمده است" }),
}).required();

// در ساخت پکیج تعداد پک از تعداد درخواست‌های سازمان محاسبه می‌شود
const createPackageSchema = packageSchema.fork("pack_count", (s) => s.forbidden());

const increaseSchema = Joi.object({ pack_count: count.required() }).required();

module.exports = { createPackageSchema, packageSchema, increaseSchema };
