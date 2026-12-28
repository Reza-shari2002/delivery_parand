const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { toAppError } = require("../../utils/transaction");

async function createManager(data) {
  try {
    return await prisma.organization_managers.create({ data });
  } catch (err) {
    if (err.code === "P2002") throw new AppError("این مدیر قبلاً برای این سازمان ثبت شده است", 409);
    throw toAppError(err);
  }
}

async function listManagers({ page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma.organization_managers.count(),
      prisma.organization_managers.findMany({
        include: { organizations: { select: { id: true, name: true } } },
        orderBy: { id: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

async function findNationalCodes(organizationId) {
  try {
    const rows = await prisma.organization_managers.findMany({
      where: { organization_id: organizationId },
      select: { national_code: true },
    });
    return rows.map((r) => r.national_code);
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { createManager, listManagers, findNationalCodes };
