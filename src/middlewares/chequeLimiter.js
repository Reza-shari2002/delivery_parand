const rateLimit = require("express-rate-limit");

const chequeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user && req.user.id ? `cheque_${req.user.id}` : req.ip),
  validate: { keyGeneratorIpFallback: false, xForwardedForHeader: false },
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      message: "تعداد درخواست‌های شما بیش از حد مجاز است، لطفاً کمی بعد تلاش کنید.",
    }),
});

module.exports = chequeLimiter;