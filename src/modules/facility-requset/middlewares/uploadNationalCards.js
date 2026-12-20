const multer = require("multer");
const AppError = require("../../../config/AppErrore");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 9, fields: 13 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png"].includes(file.mimetype)) {
      return cb(new AppError("فقط تصویر JPG یا PNG مجاز است", 400));
    }
    cb(null, true);
  },
});

module.exports = upload.fields([
  { name: "nid_front", maxCount: 1 },
  { name: "nid_back", maxCount: 1 },
  { name: "nid_front_g1", maxCount: 1 },
  { name: "nid_back_g1", maxCount: 1 },
  { name: "nid_front_g2", maxCount: 1 },
  { name: "nid_back_g2", maxCount: 1 },
  {name:"birth_cert" , maxCount:1} ,
  {name:"birth_cert_g1" , maxCount:1} ,
  {name:"birth_cert_g2" , maxCount:1} 


]);