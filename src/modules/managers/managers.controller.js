const Services = require("./managers.service");

async function createManagerController(req, res, next) {
  try {
    const data = await Services.createManagerService(req.body);
    return res.status(201).json({ success: true, message: "مدیر ثبت شد", data });
  } catch (err) {
    next(err);
  }
}

async function listManagersController(req, res, next) {
  try {
    const data = await Services.listManagersService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { createManagerController, listManagersController };
