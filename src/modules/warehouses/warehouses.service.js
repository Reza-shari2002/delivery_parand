const bcrypt = require("bcrypt");
const AppError = require("../../config/AppErrore");
const repo = require("./warehouses.reposetory");

const paginate = ({ total, rows }, page, limit) => ({
  items: rows,
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
});

async function createWarehouseService({ name, province, type, username, password }) {
  const password_hash = await bcrypt.hash(password, 10);
  return repo.createWarehouseWithAdmin({ name, province, type, username, password_hash });
}

async function listWarehousesService({ page, limit }) {
  return paginate(await repo.listWarehouses({ page, limit }), page, limit);
}

async function listCentralWarehousesService({ page, limit }) {
  const where = { type: "central", is_active: true };
  return paginate(await repo.listWarehouses({ page, limit, where }), page, limit);
}

async function getWarehouseService(id, q) {
  const warehouse = await repo.findById(id);
  if (!warehouse) throw new AppError("انبار یافت نشد", 404);

  const [stock, history, charges] = await Promise.all([
    repo.listStock(id, q.stock_page, q.stock_limit),
    repo.listHistory(id, q.history_page, q.history_limit),
    // تاریخچه شارژ فقط برای انبار مرکزی
    warehouse.type === "central" ? repo.listCharges(id, q.charge_page, q.charge_limit) : null,
  ]);

  return {
    warehouse,
    stock: paginate(stock, q.stock_page, q.stock_limit),
    charges: charges ? paginate(charges, q.charge_page, q.charge_limit) : null,
    history: paginate(history, q.history_page, q.history_limit),
  };
}

async function updateWarehouseService(id, { password, type }) {
  const password_hash = password ? await bcrypt.hash(password, 10) : null;
  return repo.updateWarehouse(id, { password_hash, type });
}

module.exports = {
  createWarehouseService,
  listWarehousesService,
  listCentralWarehousesService,
  getWarehouseService,
  updateWarehouseService,
};
