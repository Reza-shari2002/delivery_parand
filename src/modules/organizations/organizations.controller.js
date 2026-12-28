const Service = require("./organizations.service");

/** GET /admin/organizations */
async function listOrganizationsController(req, res, next) {
  try {
    const result = await Service.listOrganizationsService(req.query);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /admin/organizations/:id */
async function getOrganizationController(req, res, next) {
  try {
    const result = await Service.getOrganizationService(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /admin/organizations */
async function createOrganizationController(req, res, next) {
  try {
    const result = await Service.createOrganizationService(req.body);
    return res.status(201).json({
      success: true,
      data: result,
      message: "سازمان با موفقیت ایجاد شد",
    });
  } catch (err) {
    next(err);
  }
}

/** PUT /admin/organizations/:id */
async function updateOrganizationController(req, res, next) {
  try {
    const result = await Service.updateOrganizationService(
      req.params.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      data: result,
      message: "سازمان با موفقیت بهروزرسانی شد",
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/organizations/:id/deactivate */
async function deactivateOrganizationController(req, res, next) {
  try {
    const result = await Service.deactivateOrganizationService(req.params.id);
    return res.status(200).json({
      success: true,
      data: result,
      message: "سازمان غیرفعال شد",
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/organizations/:id/activate */
async function activateOrganizationController(req, res, next) {
  try {
    const result = await Service.activateOrganizationService(req.params.id);
    return res.status(200).json({
      success: true,
      data: result,
      message: "سازمان فعال شد",
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/organizations/:id/round */
async function changeRoundController(req, res, next) {
  try {
    const result = await Service.changeRoundService(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      data: result,
      message: "دور سازمان با موفقیت تغییر کرد",
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/organizations/:id/distribution */
async function setDistributionController(req, res, next) {
  try {
    const result = await Service.setDistributionService(req.params.id, req.body.started);
    return res.status(200).json({
      success: true,
      data: result,
      message: req.body.started ? "پخش سازمان شروع شد" : "پخش سازمان متوقف شد",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  setDistributionController,
  listOrganizationsController,
  getOrganizationController,
  createOrganizationController,
  updateOrganizationController,
  deactivateOrganizationController,
  activateOrganizationController,
  changeRoundController,
};
