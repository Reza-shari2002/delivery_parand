const AppError = require("../../config/AppErrore");
const repo = require("./managers.reposetory");
const repoOrganization = require("../organizations/organizations.reposetory");

async function createManagerService(body) {
  if (!(await repoOrganization.findOrganizationById(body.organization_id))) {
    throw new AppError("سازمان یافت نشد", 404);
  }
  return repo.createManager(body);
}

async function listManagersService({ page, limit }) {
  const { total, rows } = await repo.listManagers({ page, limit });
  return { managers: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

module.exports = { createManagerService, listManagersService };
