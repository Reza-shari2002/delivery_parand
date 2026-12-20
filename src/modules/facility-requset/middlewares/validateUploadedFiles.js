const FileType = require("file-type");
const AppError = require("../../../config/AppErrore");

const ALLOWED = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function validateUploadedFiles(requiredFields) {
  return async (req, res, next) => {
    try {
      for (const field of requiredFields) {
        const file = req.files?.[field]?.[0];
        if (!file) {
          return next(new AppError("تصویر روی و پشت کارت ملی الزامی است", 400));
        }


        const type = await FileType.fromBuffer(file.buffer);
        console.log({
  field,
  originalname: file.originalname,
  mimetypeFromUpload: file.mimetype,
  detectedType: type,
  bufferLength: file.buffer?.length,
});
        if (!type || !ALLOWED[type.mime]) {
          return next(new AppError("فقط تصویر JPG یا PNG مجاز است", 400));
        }

        file.detectedMime = type.mime;
        file.detectedExt = ALLOWED[type.mime];
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = validateUploadedFiles;