const AppError = require("../../config/AppErrore");
const repo = require("./transfers.reposetory");
const warehouseRepo = require("../warehouses/warehouses.reposetory");

const CENTRAL_ADMIN_MESSAGE = "امکان ایجاد و پاسخ به درخواست برای انبار مرکزی با ادمین کلی است";

// انبار متعلق به ادمین استف
async function ownWarehouse(adminId) {
  const warehouse = await warehouseRepo.findByAdminId(adminId);
  if (!warehouse) throw new AppError("برای این کاربر انباری تعریف نشده است", 403);
  return warehouse;
}

const format = (r) => ({
  id: r.id,
  source_name: r.source.name,
  destination_name: r.destination.name,
  quantity: r.quantity,
  status: r.status,
  package_id: r.package_id,
  package_name: r.packages.name,
  round: r.packages.round,
  organization: r.packages.organizations,
  damage_report_id: r.damage_report_id,
  damage_report: r.damage_reports,
  created_at: r.created_at,
});

async function list(where, { page, limit }) {
  const { total, rows } = await repo.list({ where, page, limit });
  return { requests: rows.map(format), total, page, limit, totalPages: Math.ceil(total / limit) };
}

const adminCreate = (body) =>
  repo.create({
    sourceId: body.source_warehouse_id,
    destinationId: body.destination_warehouse_id,
    packageId: body.package_id,
    quantity: body.quantity,
    check: (source, destination) => {
      if (source.type !== "central") throw new AppError("انبار مبدا باید مرکزی باشد", 400);
      if (destination.type === "aggregate") {
        throw new AppError("برای انبار تجمیعی از مسیر شارژ انبار تجمیعی استفاده کنید", 400);
      }
    },
  });

async function staffCreate(adminId, body) {
  const own = await ownWarehouse(adminId);
  return repo.create({
    sourceId: own.id,
    destinationId: body.destination_warehouse_id,
    packageId: body.package_id,
    quantity: body.quantity,
    damagedQuantity: body.damaged_quantity,
    damageReport: body.damage_report,
    check: (source, destination) => {
      if (source.type === "central") throw new AppError(CENTRAL_ADMIN_MESSAGE, 403);
      if (source.type === "aggregate") throw new AppError("انبار تجمیعی توسط ادمین کلی مدیریت می‌شود", 403);
      if (destination.type !== "central") throw new AppError("انبار مقصد باید مرکزی باشد", 400);
    },
  });
}

const adminList = (direction, query) =>
  list(direction === "incoming" ? { destination: { type: "central" } } : { source: { type: "central" } }, query);

async function staffList(adminId, direction, query) {
  const own = await ownWarehouse(adminId);
  const key = direction === "incoming" ? "destination_warehouse_id" : "source_warehouse_id";
  return list({ [key]: own.id }, query);
}

const adminRespond = (requestId, accepted) =>
  repo.respond({
    requestId,
    accepted,
    check: (destination) => {
      if (destination.type !== "central") throw new AppError("ادمین کلی فقط درخواست‌های مقصد مرکزی را پاسخ می‌دهد", 403);
    },
  });

async function staffRespond(adminId, requestId, accepted) {
  const own = await ownWarehouse(adminId);
  return repo.respond({
    requestId,
    accepted,
    check: (destination) => {
      if (own.type === "central" || destination.type === "central") {
        throw new AppError(CENTRAL_ADMIN_MESSAGE, 403);
      }
      if (destination.id !== own.id) throw new AppError("این درخواست متعلق به انبار شما نیست", 403);
    },
  });
}

module.exports = { adminCreate, staffCreate, adminList, staffList, adminRespond, staffRespond };
