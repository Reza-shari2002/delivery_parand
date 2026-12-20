const AppError = require("../../config/AppErrore");
const logger = require("../../config/logger");

const TIMEOUT_MS = 20000;

function maskNationalCode(code) {
  return `${code.slice(0, 3)}*****${code.slice(-2)}`;
}

// کد ملی‌ای که به ۰ ختم شود «بدون چک برگشتی» حساب می‌شود
function mockResponse(nationalCode) {
  const hasCheques = !nationalCode.endsWith("0");

  return {
    nationalCode,
    legalId: "10101234567",
    name: "رضا محمدی",
    count: hasCheques ? 1 : 0,
    chequeList: hasCheques
      ? [
          {
            accountNumber: "IR120180000000123456789012",
            amount: "250000000",
            bouncedAmount: "250000000",
            bankCode: "18",
            branchCode: "00125",
            branchDescription: "بانک تجارت - شعبه مرکزی",
            dishonoringBranchName: "بانک تجارت - شعبه ولیعصر",
            dishonorReason: "حساب دارای کسری موجودی است.",
            branchCodeBounced: "00151",
            chequeDate: "14030120",
            backDate: "14030122",
            chequeID: "1234567890123456",
            chequeNumber: "0001234567",
          },
        ]
      : [],
  };
}

// خروجی: همان بخش data پاسخ سرویس
async function fetchUnpaidCheques(nationalCode) {
  if (process.env.CHEQUE_API_MOCK === "true") {
    return mockResponse(nationalCode);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res;
  try {
    res = await fetch(process.env.CHEQUE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CHEQUE_API_TOKEN}`,
      },
      body: JSON.stringify({ nationalCode }),
      signal: controller.signal,
    });
  } catch (err) {
    logger.error("cheque provider network error", {
      nationalCode: maskNationalCode(nationalCode),
      message: err.message,
    });
    throw new AppError("ارتباط با سرویس استعلام برقرار نشد", 502);
  } finally {
    clearTimeout(timer);
  }

  let body = null;
  try {
    body = await res.json();
  } catch (err) {
    body = null;
  }

  if (!res.ok) {
    logger.error("cheque provider http error", {
      status: res.status,
      code: body?.code,
      message: body?.message,
    });
    throw new AppError("سرویس استعلام پاسخ معتبر نداد", 502);
  }

  // موفقیت = وجود data (در نمونه مستندات success برابر false است ولی data پر است)
  if (body && body.data && typeof body.data === "object") {
    return body.data;
  }

  if (body && body.success === true) {
    return { nationalCode, name: null, legalId: null, chequeList: [] };
  }

  logger.error("cheque provider unexpected body", { code: body?.code, message: body?.message });
  throw new AppError("سرویس استعلام پاسخ معتبر نداد", 502);
}

module.exports = { fetchUnpaidCheques };