const repo = require("./products.reposetory");
const AppError = require("../../config/AppErrore");

/**
 * GET: محصولات سازمان در دور فعلی
 */
async function listProducts(organizationId) {
  const org = await repo.getOrganizationById(organizationId);

  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("این سازمان غیرفعال است", 400);

  const products = await repo.listProductsByOrgAndRound(
    org.id,
    org.current_round
  );

  return {
    organization_id: org.id,
    organization_name: org.name,
    current_round: org.current_round,
    count: products.length,
    products,
  };
}

/**
 * POST: ساخت محصول جدید برای دور فعلی سازمان
 */
async function createProduct(organizationId, body) {
  const org = await repo.getOrganizationById(organizationId);

  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("این سازمان غیرفعال است", 400);

  const quantity = body.quantity ?? 0;

  const product = await repo.createProduct({
    organization_id: org.id,
    product_name: body.product_name,
    quantity,
    // مقدار اولیه باقیمانده = کل
    quantity_remaining: quantity,
    round: org.current_round,
    defective_count: body.defective_count ?? 0,
    missing_count: body.missing_count ?? 0,
    returned_count: body.returned_count ?? 0,
  });

  return product;
}

/**
 * PUT: آپدیت محصول
 *  - defective/missing/returned: مقدار را جایگزین میکند (اگر ارسال شود)
 *  - quantity: افزایشی به ازای مقدار ارسالی به total و remaining اضافه میشود
 */
async function updateProduct(organizationId, productId, body) {
  const org = await repo.getOrganizationById(organizationId);

  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("این سازمان غیرفعال است", 400);

  const product = await repo.findProductById(productId);

  if (!product) throw new AppError("محصول یافت نشد", 404);
  if (product.organization_id !== org.id)
    throw new AppError("این محصول متعلق به سازمان مشخصشده نیست", 403);

  const updated = await repo.updateProduct(productId, {
    defective_count: body.defective_count,
    missing_count: body.missing_count,
    returned_count: body.returned_count,
    quantityAdd: body.quantity,
  });

  return updated;
}

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
};
