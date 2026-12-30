const Services = require("./packages.service");

// اگر موجودی کافی نباشد، پیام شامل اقلام ناکافی است
const message = (calc) =>
  calc.sufficient ? `محصولات کافی - ${calc.built} پک` : `محصولات ناکافی - ${calc.built} پک ساخته شد`;

async function createPackageController(req, res, next) {
  try {
    const data = await Services.createPackageService(req.body);
    return res.status(201).json({ success: true, message: message(data.calculation), data });
  } catch (err) {
    next(err);
  }
}

async function increasePackageController(req, res, next) {
  try {
    const data = await Services.increasePackageService(req.params.id, req.body);
    return res.status(200).json({ success: true, message: message(data.calculation), data });
  } catch (err) {
    next(err);
  }
}

async function repackController(req, res, next) {
  try {
    const data = await Services.repackService(req.params.id, req.body);
    return res.status(200).json({ success: true, message: message(data.calculation), data });
  } catch (err) {
    next(err);
  }
}

async function listPackagesController(req, res, next) {
  try {
    const data = await Services.listPackagesService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getPackageController(req, res, next) {
  try {
    const data = await Services.getPackageService(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function organizationPackageController(req, res, next) {
  try {
    const data = await Services.organizationPackageService(req.params.id, req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function myStockController(req, res, next) {
  try {
    const data = await Services.myStockService(req.user.id, req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  organizationPackageController,
  myStockController,
  createPackageController,
  increasePackageController,
  repackController,
  listPackagesController,
  getPackageController,
};
