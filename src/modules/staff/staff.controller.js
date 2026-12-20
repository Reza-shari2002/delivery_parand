const Services = require("./staff.service");

async function getActiveOrganizationsController(req, res, next) {
  try {
    const result = await Services.getOrganizationsService();

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { getActiveOrganizationsController };