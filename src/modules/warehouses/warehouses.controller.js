const Services = require("./warehouses.service");

async function createWarehouseController(req, res, next) {
  try {
    const data = await Services.createWarehouseService(req.body);
    return res.status(201).json({ success: true, message: "انبار ایجاد شد", data });
  } catch (err) {
    next(err);
  }
}

async function listWarehousesController(req, res, next) {
  try {
    const data = await Services.listWarehousesService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listCentralWarehousesController(req, res, next) {
  try {
    const data = await Services.listCentralWarehousesService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getWarehouseController(req, res, next) {
  try {
    const data = await Services.getWarehouseService(req.params.id, req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateWarehouseController(req, res, next) {
  try {
    const data = await Services.updateWarehouseService(req.params.id, req.body);
    return res.status(200).json({ success: true, message: "انبار ویرایش شد", data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createWarehouseController,
  listWarehousesController,
  listCentralWarehousesController,
  getWarehouseController,
  updateWarehouseController,
};
