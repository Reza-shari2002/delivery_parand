const AppError = require("../../config/AppErrore");
const prisma = require("../../config/db");
const logger = require("../../config/logger");







async function listusers({ page, limit, search }) {
  const where = {
    ...(search && {
      OR: [
        { national_code: { startsWith: search } },
        { phone: { contains: search } },
        { full_name: { contains: search } },
    
      ],
    }),
  };

  try {
    const [rows, total] = await prisma.$transaction([
      prisma.users.findMany({
        where,
        orderBy: [ { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          national_code: true,
          full_name:true , 
          phone: true,
          created_at: true,
        },
      }),
      prisma.users.count({ where }),
    ]);

    return { rows, total };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


const USER_SELECT = { id: true, phone: true };

async function findOrCreateUserByPhone(phone) {
  try {
    const existing = await prisma.users.findUnique({ where: { phone }, select: USER_SELECT });
    if (existing) return existing;

    try {
      return await prisma.users.create({ data: { phone }, select: USER_SELECT });
    } catch (err) {
      // کس دیگری هم‌زمان همین شماره را ساخته است
      if (err.code === "P2002") {
        return await prisma.users.findUnique({ where: { phone }, select: USER_SELECT });
      }
      throw err;
    }
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}



module.exports.listusers = listusers;
module.exports.findOrCreateUserByPhone = findOrCreateUserByPhone;

