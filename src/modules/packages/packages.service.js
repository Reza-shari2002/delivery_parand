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

module.exports = {
  createPackageService,
  increasePackageService,
  repackService,
  listPackagesService,
  getPackageService,
};
