const rateLimit = require("express-rate-limit");
const logger = require("../../../config/logger");

const adminLoginLimiter = rateLimit({
  windowMs: 6 * 60 * 1000, // ۵ دقیقه (برای لاگین ادمین، ۵ دقیقه امن‌تر است)
  max: 5, // حداکثر ۵ تلاش در ۵ دقیقه
  standardHeaders: true,
  legacyHeaders: false,

  // کلید را بر اساس نام کاربری قرار می‌دهیم
  keyGenerator: (req) => {
    // نام کاربری را از بدنه درخواست (body) می‌گیریم
    const username = req?.body?.username;
    
    if (username) {
      // برای جلوگیری از دور زدن لیمیتر با حروف بزرگ و کوچک، آن را lowercase می‌کنیم
      return `admin_login_${username.trim().toLowerCase()}`;
    }
    
    // اگر به هر دلیلی یوزرنیمی فرستاده نشده بود، محدودیت روی IP اعمال می‌شود
    return req.ip;
  },

  validate: {
    keyGeneratorIpFallback: false,
  },

  handler: (req, res) => {
    logger.warn("Too many admin login attempts", {
      ip: req.ip,
      username: req?.body?.username || null,
    });

    return res.status(429).json({
      status: "fail",
      message: "تعداد تلاش‌های ناموفق زیاد است. لطفاً6  دقیقه دیگر تلاش کنید.",
    });
  },
});

module.exports = adminLoginLimiter;
