const Services = require("./reports.service");

async function listRequestsController(req, res, next) {
  try {
    const data = await Services.listRequestsService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { listRequestsController };
