const service = require("./products.service");

async function listProductsController(req, res, next) {
  try {
    const data = await service.listProducts(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createProductController(req, res, next) {
  try {
    const data = await service.createProduct(req.params.id, req.body);
    return res.status(201).json({
      success: true,
      message: "محصول با موفقیت ایجاد شد",
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProductController(req, res, next) {
  try {
    const data = await service.updateProduct(
      req.params.id,
      req.params.productId,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "محصول با موفقیت بروزرسانی شد",
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProductsController,
  createProductController,
  updateProductController,
};
