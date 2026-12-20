const AppError = require("../../config/AppErrore");
const logger = require("../../config/logger");

function getConfig() {
  const sandbox = process.env.ZARINPAL_SANDBOX === "true";
  return {
    merchantId: process.env.ZARINPAL_MERCHANT_ID,
    apiBase: sandbox ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com",
    payBase: sandbox ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com",
  };
}

async function postJson(url, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return await res.json();
  } catch (err) {
    logger.error("zarinpal network error", { message: err.message });
    throw new AppError("ارتباط با درگاه پرداخت برقرار نشد", 502);
  } finally {
    clearTimeout(timer);
  }
}

async function requestPayment({ amount, callbackUrl, description, mobile }) {
  const cfg = getConfig();

  const json = await postJson(`${cfg.apiBase}/pg/v4/payment/request.json`, {
    merchant_id: cfg.merchantId,
    amount, // ریال
    callback_url: callbackUrl,
    description,
    metadata: { mobile },
  });

  if (json?.data?.code !== 100 || !json.data.authority) {
    logger.error("zarinpal request failed", { errors: json?.errors });
    throw new AppError("خطا در اتصال به درگاه پرداخت", 502);
  }

  return {
    authority: json.data.authority,
    paymentUrl: `${cfg.payBase}/pg/StartPay/${json.data.authority}`,
  };
}

// کد ۱۰۰ = تایید موفق، ۱۰۱ = قبلاً تایید شده (هر دو موفق‌اند)
async function verifyPayment({ amount, authority }) {
  const cfg = getConfig();

  const json = await postJson(`${cfg.apiBase}/pg/v4/payment/verify.json`, {
    merchant_id: cfg.merchantId,
    amount,
    authority,
  });

  const code = json?.data?.code;
  if (code === 100 || code === 101) {
    return { ok: true, refId: String(json.data.ref_id) };
  }

  logger.error("zarinpal verify failed", { code, errors: json?.errors });
  return { ok: false };
}

module.exports = { requestPayment, verifyPayment };