const Services = require("./goods.service");

async function createGoodsController(req, res, next) {
  try {
    const data = await Services.createGoodsService(req.body);
    return res.status(201).json({ success: true, message: "کالا ایجاد شد", data });
  } catch (err) {
    next(err);
  }
}

async function listGoodsController(req, res, next) {
  try {
    const data = await Services.listGoodsService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateGoodsController(req, res, next) {
  try {
    const data = await Services.updateGoodsService(req.params.id, req.body);
    return res.status(200).json({ success: true, message: "کالا ویرایش شد", data });
  } catch (err) {
    next(err);
  }
}

async function listHistoryController(req, res, next) {
  try {
    const data = await Services.listHistoryService(req.queries);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { listHistoryController, createGoodsController, listGoodsController, updateGoodsController };
