const Services = require("./transfers.service");

// همه کنترلرها یک الگو دارند
const handle = (status, service) => async (req, res, next) => {
  try {
    const data = await service(req);
    return res.status(status).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  adminCreateController: handle(201, (req) => Services.adminCreate(req.body)),
  adminIncomingController: handle(200, (req) => Services.adminList("incoming", req.queries)),
  adminOutgoingController: handle(200, (req) => Services.adminList("outgoing", req.queries)),
  adminRespondController: handle(200, (req) => Services.adminRespond(req.params.id, req.body.accepted)),
  staffCreateController: handle(201, (req) => Services.staffCreate(req.user.id, req.body)),
  staffIncomingController: handle(200, (req) => Services.staffList(req.user.id, "incoming", req.queries)),
  staffOutgoingController: handle(200, (req) => Services.staffList(req.user.id, "outgoing", req.queries)),
  staffRespondController: handle(200, (req) => Services.staffRespond(req.user.id, req.params.id, req.body.accepted)),
};
