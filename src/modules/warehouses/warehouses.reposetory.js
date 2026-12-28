const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const { lockWarehouse } = require("../../utils/locks");

const warehouseSelect = {
  id: true,
  name: true,
  province: true,
  type: true,
  is_active: true,
  created_at: true,
  admins: { select: { id: true, username: true } },
};

const packageSelect = {
  id: true,
  name: true,
  round: true,
  organizations: { select: { id: true, name: true } },
};

async function createWarehouseWithAdmin({ name, province, type, username, password_hash }) {
  return runInTransaction(async (tx) => {
    if (await tx.admins.findUnique({ where: { username } })) {
      throw new AppError("این نام کاربری قبلاً ثبت شده است", 409);
    }
    if (await tx.warehouses.findUnique({ where: { name } })) {
      throw new AppError("انباری با این نام قبلاً ثبت شده است", 409);
    }
    // فقط یک انبار تجمیعی مجاز است
    if (type === "aggregate" && (await tx.warehouses.findFirst({ where: { type } }))) {
      throw new AppError("انبار تجمیعی قبلاً ایجاد شده است", 409);
    }

    const admin = await tx.admins.create({
      data: { username, password_hash, full_name: name.slice(0, 100), role: "staff" },
    });

    return tx.warehouses.create({
      data: {
        name,
        province,
        type,
        admin_id: admin.id,
        aggregate_key: type === "aggregate" ? 1 : null,
      },
      select: warehouseSelect,
    });
  });
}

async function updateWarehouse(id, { password_hash, type }) {
  return runInTransaction(async (tx) => {
    const warehouse = await lockWarehouse(tx, id);
    if (!warehouse) throw new AppError("انبار یافت نشد", 404);

    if (type && warehouse.type === "aggregate") {
      throw new AppError("نوع انبار تجمیعی قابل تغییر نیست", 400);
    }

    if (password_hash) {
      await tx.admins.update({
        where: { id: warehouse.admin_id },
        data: { password_hash, updated_at: new Date() },
      });
    }

    return tx.warehouses.update({
      where: { id },
      data: type ? { type } : {},
      select: warehouseSelect,
    });
  });
}

async function findById(id) {
  try {
    return await prisma.warehouses.findUnique({ where: { id }, select: warehouseSelect });
  } catch (err) {
    throw toAppError(err);
  }
}

async function findByAdminId(adminId) {
  try {
    return await prisma.warehouses.findUnique({ where: { admin_id: adminId } });
  } catch (err) {
    throw toAppError(err);
  }
}

async function paged(model, { where = {}, page, limit, ...args }) {
  try {
    const [total, rows] = await Promise.all([
      model.count({ where }),
      model.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { id: "desc" }, ...args }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

const listWarehouses = ({ page, limit, where }) =>
  paged(prisma.warehouses, { where, page, limit, select: warehouseSelect });

const listStock = (warehouseId, page, limit) =>
  paged(prisma.warehouse_packages, {
    where: { warehouse_id: warehouseId },
    page,
    limit,
    select: { quantity: true, updated_at: true, packages: { select: packageSelect } },
  });

const listCharges = (warehouseId, page, limit) =>
  paged(prisma.warehouse_charges, {
    where: { warehouse_id: warehouseId },
    page,
    limit,
    select: { id: true, quantity: true, created_at: true, packages: { select: packageSelect } },
  });

const listHistory = (warehouseId, page, limit) =>
  paged(prisma.transfer_history, {
    where: { OR: [{ source_warehouse_id: warehouseId }, { destination_warehouse_id: warehouseId }] },
    page,
    limit,
    select: {
      id: true,
      quantity: true,
      created_at: true,
      source: { select: { id: true, name: true } },
      destination: { select: { id: true, name: true } },
      packages: { select: packageSelect },
    },
  });

module.exports = {
  createWarehouseWithAdmin,
  updateWarehouse,
  findById,
  findByAdminId,
  listWarehouses,
  listStock,
  listCharges,
  listHistory,
};
