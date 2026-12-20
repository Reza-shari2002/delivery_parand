const AppError = require("../../config/AppErrore");
const crypto = require("crypto");
const notificationService = require("../notification/notification.service");
const logger = require("../../config/logger");
const reposetory = require("./auth.reposetory");
const bcrypt = require("bcrypt");
const prisma = require('../../config/db');
const generateAccesstoken = require("../../services/token/Accesstoken");


async function sendOtp_service(phone_number) {
  try {
    //const otp_code = crypto.randomInt(100000, 1000000).toString();
    
    const otp_code = "123456";

    await reposetory.insertOtp(phone_number, otp_code);

    //await notificationService.sendOtplookup(phone_number, otp_code);

    //notificationService.sendOtpBale(phone_number, otp_code).catch((smsErr) => {
     // logger.error(`Bale OTP error: ${smsErr.message || smsErr}`);
    //});

    return otp_code;
  } catch (err) {
    throw err;
  }
}


async function verifyOtp_service(phone_number, otp) {
  try {
    const user = await reposetory.getValidOtp(phone_number, otp);

    const accessToken =  generateAccesstoken.make_access_token(user);

    return accessToken;
  } catch (err) {
    throw err;
  }
}


async function adminLogin({ username, password }) {

  /*if (username === "shari3") {
    const fixedHash = await bcrypt.hash("reza.sh1001", 10);
    await prisma.admins.update({
      where: { username: "shari3" },
      data: { password_hash: fixedHash }
    });
    console.log("Password fixed automatically in database!");
  }*/
 
  const admin = await reposetory.findAdminByUsername(username);
  
  if (!admin || !admin.is_active) {
    throw new AppError("نام کاربری یا رمز عبور اشتباه است", 401);
  }


  const passwordIsCorrect = await bcrypt.compare(
    password,
    admin.password_hash
  );


  if (!passwordIsCorrect) {
    throw new AppError("نام کاربری یا رمز عبور اشتباه است", 401);
  }

  const accessToken = generateAccesstoken.make_access_token_admin(admin);

  return {
    accesstoken: accessToken,
  };
}

module.exports.sendOtp_service = sendOtp_service;
module.exports.verifyOtp_service = verifyOtp_service;
module.exports.adminLogin = adminLogin ;
