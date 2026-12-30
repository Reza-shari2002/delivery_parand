const AppError = require("../../config/AppErrore");
const repo = require("./packages.reposetory");

const createPackageService = (body) => repo.createPackage(body);

const increasePackageService = (id, { pack_count }) => repo.increasePackage(id, pack_count);

const repackService = (id, body) => repo.repack(id, body);

async function listPackagesService({ page, limit }) {
  const { total, rows } = await repo.listPackages({ page, limit });
  return { packages: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function getPackageService(id) {
  const pkg = await repo.findDetail(id);
  if (!pkg) throw new AppError("پکیج یافت نشد", 404);
  return pkg;
}

async function organizationPackageService(organizationId, { page, limit }) {
  const data = await repo.organizationPackage(organizationId, { page, limit });
  if (!data) throw new AppError("سازمان یافت نشد", 404);
  return { ...data, page, limit, totalPages: Math.ceil(data.total / limit) };
}

async function myStockService(adminId, organizationId) {
  const data = await repo.myStock(adminId, organizationId);
  if (!data) throw new AppError("انبار یا سازمان یافت نشد", 404);
  return data;
}

module.exports = {
  organizationPackageService,
  myStockService,
  createPackageService,
  increasePackageService,
  repackService,
  listPackagesService,
  getPackageService,
};
