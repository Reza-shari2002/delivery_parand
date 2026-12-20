const multer = require("multer");
const AppError = require("../config/AppErrore");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: (req, file, cb) => {
    if (!/\.xlsx$/i.test(file.originalname)) {
      return cb(new AppError("فقط فایل اکسل با فرمت xlsx مجاز است", 400));
    }
    cb(null, true);
  },
});

module.exports = upload.single("members_file");