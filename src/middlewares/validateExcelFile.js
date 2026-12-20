const FileType = require("file-type");
const AppError = require("../config/AppErrore");

function validateExcelFile({ required }) {
  return async (req, res, next) => {
    try {
      const file = req.file;

      if (!file) {
        return required
          ? next(new AppError("فایل اکسل کارمندان الزامی است", 400))
          : next();
      }

      // xlsx در واقع یک zip است؛ بعضی فایل‌های ساخته‌شده با ابزارهای دیگر zip تشخیص داده می‌شوند
      const type = await FileType.fromBuffer(file.buffer);
      if (!type || !["xlsx", "zip"].includes(type.ext)) {
        return next(new AppError("فایل ارسالی یک فایل اکسل معتبر نیست", 400));
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = validateExcelFile;