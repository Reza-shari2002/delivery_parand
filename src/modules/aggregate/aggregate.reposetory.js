const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const locks = require("../../utils/locks");
const { assertTransferable } = require("../transfers/transfers.conditions");

async function findAggregate() {
  try {
    return await prisma.warehouses.findFirst({ where: { type: "aggregate" } });
  } catch (err) {
    throw toAppError(err);
  }
}

// جابه‌جایی مستقیم (بدون درخواست) بین انبار مرکزی و تجمیعی
async function move({ sourceId, destinationId, centralId, packageId, quantity }) {
  return runInTransaction(async (tx) => {
    const { source, destination } = await assertTransferable(tx, {
      sourceId,
      destinationId,
      packageId,
      needed: quantity,
    });
    const central = source.id === centralId ? source : destination;
    if (central.type !== "central") throw new AppError("انبار انتخاب شده مرکزی نیست", 400);

    await locks.addStock(tx, sourceId, packageId, -quantity);
    await locks.addStock(tx, destinationId, packageId, quantity);

    return tx.transfer_history.create({
      data: {
        source_warehouse_id: sourceId,
        destination_warehouse_id: destinationId,
        package_id: packageId,
        quantity,
      },
    });
  });
}

async function deliver(warehouseId, data) {
  return runInTransaction(async (tx) => {
    if (!(await tx.packages.findUnique({ where: { id: data.package_id } }))) {
      throw new AppError("پکیج یافت نشد", 404);
    }

    const warehouse = await locks.lockWarehouse(tx, warehouseId, { share: true });
    if (!warehouse.is_active) throw new AppError("انبار تجمیعی غیرفعال است", 400);

    const stock = await locks.lockStock(tx, warehouseId, data.package_id);
    if (stock < data.quantity) throw new AppError(`موجودی انبار تجمیعی کافی نیست (موجودی: ${stock})`, 400);

    await locks.addStock(tx, warehouseId, data.package_id, -data.quantity);
    return tx.aggregate_deliveries.create({ data });
  });
}

async function listDeliveries({ page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma.aggregate_deliveries.count(),
      prisma.aggregate_deliveries.findMany({
        include: {
          packages: {
            select: { name: true, round: true, organizations: { select: { name: true } } },
          },
        },
        orderBy: { id: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { listDeliveries, findAggregate, move, deliver };
