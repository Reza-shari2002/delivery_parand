const AppError = require("../../config/AppErrore");
const logger = require("../../config/logger");
const repo = require("./payment.reposetory");
const zarinpal = require("./zarinpal.gateway");

const {normalizeDigits , normalizeText} = require("../../utils/text");

const SERVICE_TYPE = "org_facility";

async function createPaymentService({
  userId,
  phone,
  requestId,
  description,
  serviceType = SERVICE_TYPE,
  feeKey = "resubmit_fee",
  callbackUrl = process.env.ZARINPAL_CALLBACK_URL,
}) {
  const fee = await getFeeAmount(feeKey);

  const gateway = await zarinpal.requestPayment({
    amount: fee,
    callbackUrl,
    description,
    mobile: phone,
  });

  await repo.createTransaction({
    requestId,
    userId,
    serviceType,
    authority: gateway.authority,
    amount: fee,
  });

  return { payment_url: gateway.paymentUrl, amount: fee };
}

async function findSuccessfulTransaction({ requestId, userId, serviceType }) {
  return repo.findSuccessfulTransaction({ requestId, userId, serviceType });
}

async function findUnusedSuccessfulTransaction({ requestId, userId }) {
  return repo.findUnusedSuccessfulTransaction({ requestId, userId, serviceType: SERVICE_TYPE });
}

async function handleZarinpalCallbackService({ authority, status }) {
  const tx = await repo.findTransactionByAuthority(authority);
  if (!tx) return { ok: false, reason: "not_found" };

  const requestId = tx.request_id;

  // بارِ دوم Callback (رفرش صفحه): نتیجه قبلی را بدون Verify دوباره برمی‌گردانیم
  if (tx.status === "success") return { ok: true, requestId };
  if (tx.status === "failed") return { ok: false, reason: "failed", requestId };

  if (status !== "OK") {
    await repo.markTransactionFailed(tx.id);
    return { ok: false, reason: "cancelled", requestId };
  }

  let result;
  try {
    // مبلغ از دیتابیس خوانده می‌شود، نه از Query که کاربر می‌تواند دست‌کاری کند
    result = await zarinpal.verifyPayment({ amount: Number(tx.amount), authority });
  } catch (err) {
    // خطای شبکه: وضعیت pending می‌ماند تا Callback دوباره قابل‌تلاش باشد
    logger.error("verify error", { authority, message: err.message });
    return { ok: false, reason: "verify_error", requestId };
  }

  if (!result.ok) {
    await repo.markTransactionFailed(tx.id);
    return { ok: false, reason: "failed", requestId };
  }

  await repo.markTransactionSuccess(tx.id, result.refId);
  logger.info("payment verified", { transactionId: tx.id });
  return { ok: true, requestId };
}





async function getFeeAmount(feeKey) {
  try{
  const fee = Number(await repo.getSettingValue(feeKey));
  if (!Number.isInteger(fee) || fee <= 0) {
    throw new AppError("هزینه این سرویس تنظیم نشده است", 500);
  }
  return fee;}
  catch(err){
    throw err;
  }
}



////get all transaction





async function listTransactionService({  page, limit, search }) {
 

  const q = search ? normalizeText(normalizeDigits(search)) : undefined;
  const { rows, total } = await repo.listTransactions({  page, limit, search: q });

  return {
    transactions: rows.map((m) => ({
      id: m.id,
      national_code: m.users.national_code,
      full_name: m.users.full_name,
      phone: m.users.phone,
      created_at: m.created_at,
      status:m.status ,
       service_type: m.service_type , 
       
       
        request_id : m.request_id ,  

    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

module.exports = {
  createPaymentService,
  findUnusedSuccessfulTransaction,
  findSuccessfulTransaction,
  getFeeAmount , 
  handleZarinpalCallbackService,
  listTransactionService
};