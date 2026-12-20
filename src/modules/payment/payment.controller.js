const logger = require("../../config/logger");
const Services = require("./payment.service");
const validation = require("./payment.validation");

function redirectToApp(res, { ok, reason, requestId }) {
  const params = new URLSearchParams({ status: ok ? "success" : "failed" });
  if (!ok && reason) params.set("reason", reason);
  if (requestId) params.set("request_id", String(requestId));
  return res.redirect(`${process.env.USER_APP_URL}/organizations/facilty/request/payment-result?${params.toString()}`);
}

// کاربر در مرورگر است، پس به‌جای JSON خطا، به صفحه فرانت هدایت می‌شود
async function zarinpalCallbackController(req, res) {
  try {
    const { error, value } = validation.callback_query_schema.validate(req.query, {
      stripUnknown: true,
    });
    if (error) return redirectToApp(res, { ok: false, reason: "invalid" });

    const result = await Services.handleZarinpalCallbackService({
      authority: value.Authority,
      status: value.Status,
    });

    return redirectToApp(res, result);
  } catch (err) {
    logger.error("callback error", { message: err.message });
    return redirectToApp(res, { ok: false, reason: "server_error" });
  }
}



////all transaction




async function listTransactionsController(req, res, next) {
  try {
    const result = await Services.listTransactionService({
      page: req.queries.page,
      limit: req.queries.limit,
      search: req.queries.search,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}



module.exports = { zarinpalCallbackController  , listTransactionsController};