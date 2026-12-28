const prisma = require("../config/db");
const AppError = require("../config/AppErrore");
const logger = require("../config/logger");

const MAX_RETRY = 3;

// تبدیل خطای دیتابیس به AppError
function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err.code === "P2002") return new AppError("رکورد تکراری است", 409);
  if (isLockError(err)) return new AppError("عملیات هم‌زمان رخ داد، دوباره تلاش کنید", 409);
  logger.error("database error", { message: err.message });
  return new AppError("خطای سرور", 500);
}

function isLockError(err) {
  return err.code === "P2034" || /deadlock|lock wait timeout/i.test(err.message || "");
}

// تراکنش با ReadCommitted و تلاش مجدد در صورت deadlock
async function runInTransaction(work) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(work, {
        isolationLevel: "ReadCommitted",
        maxWait: 10000,
        timeout: 15000,
      });
    } catch (err) {
      if (isLockError(err) && attempt < MAX_RETRY) continue;
      throw toAppError(err);
    }
  }
}

module.exports = { runInTransaction, toAppError };
