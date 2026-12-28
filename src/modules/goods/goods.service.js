const AppError = require("../../config/AppErrore");
const repo = require("./goods.reposetory");

async function createGoodsService({ name, quantity }) {
  if (await repo.findByName(name)) throw new AppError("کالایی با این نام قبلاً ثبت شده است", 409);
  return repo.createGoods({ name, quantity });
}

async function listGoodsService({ page, limit }) {
  const { total, rows } = await repo.listGoods({ page, limit });
  return { goods: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function updateGoodsService(id, { quantity }) {
  if (!(await repo.findById(id))) throw new AppError("کالا یافت نشد", 404);
  return repo.updateQuantity(id, quantity);
}

module.exports = { createGoodsService, listGoodsService, updateGoodsService };
