const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");

async function getOrganizationById(id) {
  try {
    return await prisma.organizations.findUnique({
      where: { id: Number(id) },
      select: { id: true, current_round: true, is_active: true, name: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function listProductsByOrgAndRound(organizationId, round) {
  try {
    return await prisma.products.findMany({
      where: {
        organization_id: Number(organizationId),
        round: Number(round),
      },
      orderBy: { id: "asc" },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findProductById(productId) {
  try {
    return await prisma.products.findUnique({
      where: { id: Number(productId) },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function createProduct(data) {
  try {
    return await prisma.products.create({ data });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * آپدیت محصول: quantity فقط افزایشی (به total و remaining اضافه میشود)
 */
async function updateProduct(productId, payload) {
  try {
    const data = {};

    if (payload.defective_count !== undefined)
      data.defective_count = payload.defective_count;

    if (payload.missing_count !== undefined)
      data.missing_count = payload.missing_count;

    if (payload.returned_count !== undefined)
      data.returned_count = payload.returned_count;

    if (payload.quantityAdd !== undefined && payload.quantityAdd > 0) {
      data.quantity = { increment: payload.quantityAdd };
      data.quantity_remaining = { increment: payload.quantityAdd };
    }

    return await prisma.products.update({
      where: { id: Number(productId) },
      data,
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

module.exports = {
  getOrganizationById,
  listProductsByOrgAndRound,
  findProductById,
  createProduct,
  updateProduct,
};
