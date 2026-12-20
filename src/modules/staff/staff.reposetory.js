const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");





async function getActiveOrganizations() {
  try {
    const organizations = await prisma.organizations.findMany({
      where:{is_active:true} , select:{id:true , name:true}
    })
    return organizations;

  }
  catch (err) {
    throw new AppError(err.message , 500);
  }
}






module.exports = { getActiveOrganizations };