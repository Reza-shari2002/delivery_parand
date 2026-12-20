const AppError = require("../../config/AppErrore");
const prisma = require("../../config/db");
const logger = require("../../config/logger");


async function insertOtp(phone , otp_code) {
  try{
    const expires_at = new Date(Date.now() + 2 * 60 * 1000);
    const [s , s2] =  await prisma.$transaction([
      prisma.otp_codes.updateMany(
        {where:{phone:phone , is_used:false} , data:{is_used:true}} 
      )
      
      , 
         prisma.otp_codes.create({data:{phone:phone , code:otp_code , expires_at :expires_at}})
    ]);
     return 

  }
  catch(err){
    throw new AppError(err.message , 500);
  }
}



async function getValidOtp(phone, code) {
  try {
    const result2 = await prisma.$transaction(async (tx) => {
      const result = await tx.otp_codes.findFirst({
        where: {
          expires_at: { gt: new Date() },
          is_used: false,
          code: code,
          phone: phone,
        },
        orderBy: {
          id: "desc", // جدیدترین کد انتخاب شود
        },
      });

      if (!result) {
        throw new AppError("کد وارد شده اشتباه است یا منقضی شده", 400);
      }

      const updatedOtp = await tx.otp_codes.update({
        where: {
          id: Number(result.id),
        },
        data: {
          is_used: true,
        },
      });

      // ✅ تغییر const به let
      let user = await tx.users.findUnique({
        where: {
          phone: phone,
        },
      });

      if (!user) {
        user = await tx.users.create({
          data: {
            phone: phone,
          },
        });
      }

      return { user: user };
    });

    return result2.user;
  } catch (err) {
    if (!err.statuscode) {
      throw new AppError(err.message, 500);
    }
    throw err;
  }
}



async function findAdminByUsername(username) {
  try {
    return await prisma.admins.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        password_hash: true,
        full_name: true,
        role: true,
        is_active: true,
      },
    });
  } catch (err) {
    logger.error("Database error in findAdminByUsername:", err.message);
    throw new AppError("خطای سرور", 500);
  }
}






module.exports.insertOtp = insertOtp;
module.exports.getValidOtp = getValidOtp;
module.exports.findAdminByUsername = findAdminByUsername ; 