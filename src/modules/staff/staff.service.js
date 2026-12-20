const AppError = require("../../config/AppErrore");
const repo = require("./staff.reposetory");


async function getOrganizationsService() {
  try{
    return await repo.getActiveOrganizations();
  }
  catch(err){
    throw err;
  }
}

module.exports = { getOrganizationsService };