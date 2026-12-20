const AppError = require("../../config/AppErrore");
const SendotpLookupApi = require("./integration/SendlookupKavehnegar");
const sendarrayKavenegar = require("./integration/SendNotificationApiKavenegar");
const SendOtpBaleApi = require("./integration/SendOtpBaleApi");

const repo = require('./notification.reposetory');

const logger = require("../../config/logger");








async function sendOtplookup(phone_number, otpcode) {
  try {
    const result = await SendotpLookupApi(phone_number, otpcode);
    return result;
  } catch (err) {
    logger.error("500", { message: err.message });
    throw new AppError("can not send otp notif", 500);
  }
}




async function sendOtpBale(phone_number, otpcode) {
  try {
    const result = await SendOtpBaleApi(phone_number, otpcode);
    return result;
  } catch (err) {
    logger.error("خطا در سرویس ارسال OTP بله", { message: err.message });
    throw new AppError("ارسال رمز یکبار مصرف از طریق بله ناموفق بود.", 500);
  }
}

async function sendResultMessage(phone,message) {
  try{
    const messageTexts = [message];
    const phones = [phone];

    
    //await sendarrayKavenegar(messageTexts , phones);



    return;


  }
  catch(err){
    throw err;
  }
}





module.exports.sendOtplookup = sendOtplookup;
module.exports.sendOtpBale= sendOtpBale;
module.exports.sendResultMessage = sendResultMessage;