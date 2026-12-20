const AppError = require("../config/AppErrore");

function requireSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== "super") {
    return next(new AppError("دسترسی غیرمجاز", 403));
  }
  return next();
}

module.exports = requireSuperAdmin;