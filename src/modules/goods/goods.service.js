const AppError = require("../../config/AppErrore");
const repo = require("./goods.reposetory");

const createGoodsService = (body) => repo.createGoods(body);

// سازمان و دور فعلی آن
async function currentScope(organizationId) {
  const org = await repo.findOrganization(organizationId);
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  return { organization_id: org.id, round: org.current_round };
}

const paged = (key, { total, rows }, { page, limit }) => ({
  [key]: rows,
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
});

async function listGoodsService(query) {
  const where = await currentScope(query.organization_id);
  return paged("goods", await repo.list("goods", where, query), query);
}

async function listHistoryService(query) {
  const where = await currentScope(query.organization_id);
  return paged("history", await repo.list("goods_history", where, query), query);
}

const updateGoodsService = (id, { quantity }) => repo.addQuantity(id, quantity);

module.exports = { listHistoryService, createGoodsService, listGoodsService, updateGoodsService };
