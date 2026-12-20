const Services = require("./calendar.service");

async function getSettingsController(req, res, next) {
  try {
    const result = await Services.getSettingsService({
      from: req.queries.from,
      to: req.queries.to,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function updateSettingsController(req, res, next) {
  try {
    const result = await Services.updateSettingsService(req.body);

    return res.status(200).json({
      success: true,
      data: result,
      message: "تنظیمات تقویم ذخیره شد",
    });
  } catch (err) {
    next(err);
  }
}

async function getUsageController(req, res, next) {
  try {
    const result = await Services.getUsageService({
      from: req.queries.from,
      to: req.queries.to,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettingsController, updateSettingsController, getUsageController };