const prisma = require("../../config/db");
const AppError = require('../../config/AppErrore');



async function createSmsLog({ phone, purpose, requestId, message, status }) {
  try {
    return await prisma.sms_logs.create({
      data: {
        phone,
        purpose,
        request_id: requestId ? Number(requestId) : null,
        message: message.slice(0, 500),
        status,
      },
      select: { id: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

module.exports.createSmsLog = createSmsLog;