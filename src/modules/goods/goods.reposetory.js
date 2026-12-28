const prisma = require("../../config/db");
const { toAppError } = require("../../utils/transaction");

async function findByName(name) {
  try {
    return await prisma.goods.findUnique({ where: { name } });
  } catch (err) {
    throw toAppError(err);
  }
}

async function findById(id) {
  try {
    return await prisma.goods.findUnique({ where: { id } });
  } catch (err) {
    throw toAppError(err);
  }
}

async function createGoods(data) {
  try {
    return await prisma.goods.create({ data });
  } catch (err) {
    throw toAppError(err);
  }
}

async function listGoods({ page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma.goods.count(),
      prisma.goods.findMany({ orderBy: { id: "desc" }, skip: (page - 1) * limit, take: limit }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

async function updateQuantity(id, quantity) {
  try {
    return await prisma.goods.update({ where: { id }, data: { quantity } });
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { findByName, findById, createGoods, listGoods, updateQuantity };
