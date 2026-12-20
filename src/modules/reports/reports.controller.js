const Services = require("./reports.service");

async function listRequestsController(req, res, next) {
  try {
    const result = await Services.listRequestsService(req.queries);

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getRequestDetailController(req, res, next) {
  try {
    const result = await Services.getRequestDetailService({ requestId: req.params.id });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { listRequestsController, getRequestDetailController };