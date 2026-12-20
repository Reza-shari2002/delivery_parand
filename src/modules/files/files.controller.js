const AppError = require("../../config/AppErrore");
const Services = require("./files.service");

async function serveFileController(req, res, next) {
  try {
    const file = await Services.getFileForAccessService({
      user: req.user,
      fileId: req.params.id,
    });
 
    res.sendFile(
      file.absolutePath,
      {
        dotfiles: "deny",
        headers: {
          "Content-Type": file.mime_type,
          "Content-Disposition": "inline",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      },
      (err) => {
        // فایل در دیتابیس هست ولی روی دیسک نیست
        if (err && !res.headersSent) {
          next(new AppError("فایل یافت نشد", 404));
        }
      }
    );
  } catch (err) {
    next(err);
  }
}

module.exports = { serveFileController };