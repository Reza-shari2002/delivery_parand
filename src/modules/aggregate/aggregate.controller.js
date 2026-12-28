const Services = require("./aggregate.service");

async function chargeController(req, res, next) {
  try {
    const data = await Services.chargeService(req.body);
    return res.status(201).json({ success: true, message: "انبار تجمیعی شارژ شد", data });
  } catch (err) {
    next(err);
  }
}

async function returnController(req, res, next) {
  try {
    const data = await Services.returnService(req.body);
    return res.status(201).json({ success: true, message: "کالا به انبار مرکزی برگشت", data });
  } catch (err) {
    next(err);
  }
}

async function deliveryController(req, res, next) {
  try {
    const data = await Services.deliveryService(req.body);
    return res.status(201).json({ success: true, message: "تحویل تجمیعی ثبت شد", data });
  } catch (err) {
    next(err);
  }
}

async function listDeliveriesController(req, res, next) {
  try {
    const data = await Services.listDeliveriesService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { listDeliveriesController, chargeController, returnController, deliveryController };
