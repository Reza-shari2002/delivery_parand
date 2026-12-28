const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const locks = require("../../utils/locks");
const { assertTransferable } = require("./transfers.conditions");

async function create({ sourceId, destinationId, packageId, quantity, damagedQuantity = 0, damageReport, check }) {
  return runInTransaction(async (tx) => {
    const { source, destination, pkg } = await assertTransferable(tx, {
      sourceId,
      destinationId,
      packageId,
      needed: quantity + damagedQuantity,
    });
    check(source, destination);

    // انبار مبدا قفل است، پس دو درخواست هم‌زمان نمی‌توانند هر دو ثبت شوند
    const pending = await tx.transfer_requests.findFirst({
      where: {
        source_warehouse_id: sourceId,
        destination_warehouse_id: destinationId,
        package_id: packageId,
        status: "pending",
      },
    });
    if (pending) throw new AppError("یک درخواست در انتظار برای این مبدا، مقصد و پکیج وجود دارد", 409);

    let report = null;
    if (damagedQuantity > 0) {
      report = await tx.damage_reports.create({
        data: {
          warehouse_id: sourceId,
          package_name: pkg.name,
          organization_id: pkg.organization_id,
          round: pkg.round,
          quantity: damagedQuantity,
          report_text: damageReport,
        },
      });
    }

    return tx.transfer_requests.create({
      data: {
        source_warehouse_id: sourceId,
        destination_warehouse_id: destinationId,
        package_id: packageId,
        quantity,
        damage_report_id: report ? report.id : null,
      },
    });
  });
}

async function respond({ requestId, accepted, check }) {
  return runInTransaction(async (tx) => {
    // ابتدا خود درخواست قفل می‌شود تا دو پاسخ هم‌زمان ممکن نباشد
    await tx.$queryRaw`SELECT id FROM transfer_requests WHERE id = ${requestId} FOR UPDATE`;
    const request = await tx.transfer_requests.findUnique({
      where: { id: requestId },
      include: { damage_reports: true, destination: true },
    });

    if (!request) throw new AppError("درخواست یافت نشد", 404);
    check(request.destination);
    if (request.status !== "pending") throw new AppError("به این درخواست قبلاً پاسخ داده شده است", 400);

    if (!accepted) {
      return tx.transfer_requests.update({ where: { id: requestId }, data: { status: "rejected" } });
    }

    const damaged = request.damage_reports?.quantity ?? 0;
    const { destination } = await assertTransferable(tx, {
      sourceId: request.source_warehouse_id,
      destinationId: request.destination_warehouse_id,
      packageId: request.package_id,
      needed: request.quantity + damaged,
    });
    check(destination); // نوع انبار ممکن است قبل از قفل تغییر کرده باشد

    // از مبدا سالم + خراب کم می‌شود و فقط سالم‌ها به مقصد می‌رسند
    await locks.addStock(tx, request.source_warehouse_id, request.package_id, -(request.quantity + damaged));
    await locks.addStock(tx, request.destination_warehouse_id, request.package_id, request.quantity);

    await tx.transfer_history.create({
      data: {
        source_warehouse_id: request.source_warehouse_id,
        destination_warehouse_id: request.destination_warehouse_id,
        package_id: request.package_id,
        quantity: request.quantity,
      },
    });

    return tx.transfer_requests.update({ where: { id: requestId }, data: { status: "accepted" } });
  });
}

async function list({ where, page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma.transfer_requests.count({ where }),
      prisma.transfer_requests.findMany({
        where,
        include: {
          source: { select: { name: true } },
          destination: { select: { name: true } },
          damage_reports: { select: { quantity: true, report_text: true } },
          packages: {
            select: { name: true, round: true, organizations: { select: { id: true, name: true } } },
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

module.exports = { create, respond, list };
