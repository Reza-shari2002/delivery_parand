const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const locks = require("../../utils/locks");
const { logGoods } = require("../../utils/history");

async function findOrganization(id) {
  try {
    return await prisma.organizations.findUnique({ where: { id } });
  } catch (err) {
    throw toAppError(err);
  }
}

async function lockActiveOrganization(tx, id) {
  const org = await locks.lockOrganization(tx, id, { share: true });
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);
  return org;
}

async function createGoods({ name, quantity, organization_id }) {
  return runInTransaction(async (tx) => {
    const org = await lockActiveOrganization(tx, organization_id);
    const data = { name, organization_id, round: org.current_round };

    if (await tx.goods.findFirst({ where: data })) {
      throw new AppError("کالایی با این نام در این سازمان و دور ثبت شده است", 409);
    }
    const goods = await tx.goods.create({ data: { ...data, quantity } });
    await logGoods(tx, { goods, organizationId: org.id, round: org.current_round, quantity, description: "ایجاد" });
    return goods;
  });
}

async function addQuantity(id, amount) {
  return runInTransaction(async (tx) => {
    const found = await tx.goods.findUnique({ where: { id } });
    if (!found) throw new AppError("کالا یافت نشد", 404);
    if (!found.organization_id) throw new AppError("این کالا به سازمانی منتسب نیست", 400);

    const org = await lockActiveOrganization(tx, found.organization_id);
    if (found.round !== org.current_round) throw new AppError("دور این کالا پایان یافته است", 400);

    await locks.lockGoods(tx, [id]);
    const goods = await tx.goods.update({ where: { id }, data: { quantity: { increment: amount } } });
    await logGoods(tx, { goods, organizationId: org.id, round: found.round, quantity: amount, description: "افزودن تعداد کالا" });
    return goods;
  });
}

async function list(model, where, { page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma[model].count({ where }),
      prisma[model].findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * limit, take: limit }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { findOrganization, createGoods, addQuantity, list };
