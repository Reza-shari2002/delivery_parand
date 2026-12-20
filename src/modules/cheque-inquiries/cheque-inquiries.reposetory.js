const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");

const SELECT = {
  id: true,
  user_id: true,
  transaction_id: true,
  national_code: true,
  status: true,
  attempts: true,
  processing_started_at: true,
  created_at: true,
  completed_at: true,
  result_data: true,
};

async function findLatestByUser(userId) {
  try {
    return await prisma.cheque_inquiry_requests.findFirst({
      where: { user_id: Number(userId) },
      orderBy: { id: "desc" },
      select: SELECT,
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findByIdForUser({ id, userId }) {
  try {
    return await prisma.cheque_inquiry_requests.findFirst({
      where: { id: Number(id), user_id: Number(userId) },
      select: SELECT,
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function createRequest(userId) {
  try {
    return await prisma.cheque_inquiry_requests.create({
      data: { user_id: Number(userId) },
      select: SELECT,
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

// مصرف اتمی: فقط یک درخواست هم‌زمان می‌تواند به processing برود
async function claimForProcessing({ id, userId, transactionId, nationalCode, staleBefore, maxAttempts }) {
  try {
    const result = await prisma.cheque_inquiry_requests.updateMany({
      where: {
        id: Number(id),
        user_id: Number(userId),
        attempts: { lt: maxAttempts },
        OR: [
          { status: "open" },
          { status: "processing", processing_started_at: { lt: staleBefore } },
        ],
      },
      data: {
        status: "processing",
        processing_started_at: new Date(),
        attempts: { increment: 1 },
        transaction_id: Number(transactionId),
        national_code: nationalCode,
        terms_accepted_at: new Date(),
      },
    });
    return result.count;
  } catch (err) {
    if (err.code === "P2002") {
      throw new AppError("این پرداخت قبلاً استفاده شده است", 409);
    }
    throw new AppError(err.message, 500);
  }
}

async function completeRequest({ id, resultData }) {
  try {
    const result = await prisma.cheque_inquiry_requests.updateMany({
      where: { id: Number(id), status: "processing" },
      data: {
        status: "completed",
        result_data: resultData,
        completed_at: new Date(),
        processing_started_at: null,
      },
    });
    return result.count;
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function releaseRequest(id) {
  try {
    return await prisma.cheque_inquiry_requests.updateMany({
      where: { id: Number(id), status: "processing" },
      data: { status: "open", processing_started_at: null },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

module.exports = {
  findLatestByUser,
  findByIdForUser,
  createRequest,
  claimForProcessing,
  completeRequest,
  releaseRequest,
};