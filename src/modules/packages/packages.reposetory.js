const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const locks = require("../../utils/locks");
const { calculatePacks, shortageText } = require("./packages.calculator");

const summarySelect = {
  id: true,
  name: true,
  round: true,
  warehouse_id: true,
  created_at: true,
  organizations: { select: { id: true, name: true } },
};

function assertOrganization(org) {
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);
}

async function assertCentralWarehouse(tx, warehouseId) {
  const warehouse = await locks.lockWarehouse(tx, warehouseId);
  if (!warehouse) throw new AppError("انبار یافت نشد", 404);
  if (!warehouse.is_active) throw new AppError("انبار غیرفعال است", 400);
  if (warehouse.type !== "central") throw new AppError("پکیج فقط در انبار مرکزی شارژ می‌شود", 400);
  return warehouse;
}

// قفل کالاها و اطمینان از وجود همه آن‌ها
async function lockItemsGoods(tx, items) {
  const goods = await locks.lockGoods(tx, items.map((i) => i.goods_id));
  if (goods.length !== items.length) throw new AppError("برخی کالاها یافت نشدند", 404);
  return goods;
}

// ساخت پک: کم کردن از کالا، اضافه به انبار، ثبت در تاریخچه شارژ
async function buildPacks(tx, { packageId, warehouseId, items, goods, packCount }) {
  const calc = calculatePacks(items, goods, packCount);
  if (calc.built === 0) {
    throw new AppError(`موجودی برای ساخت حتی یک پک کافی نیست: ${shortageText(calc.shortages)}`, 400);
  }

  for (const item of items) {
    await tx.goods.update({
      where: { id: item.goods_id },
      data: { quantity: { decrement: item.quantity * calc.built } },
    });
  }

  await locks.addStock(tx, warehouseId, packageId, calc.built);
  await tx.warehouse_charges.create({
    data: { warehouse_id: warehouseId, package_id: packageId, quantity: calc.built },
  });

  return calc;
}

async function createPackage({ name, organization_id, warehouse_id, pack_count, items }) {
  return runInTransaction(async (tx) => {
    const org = await locks.lockOrganization(tx, organization_id);
    assertOrganization(org);

    const exists = await tx.packages.findFirst({
      where: { organization_id, round: org.current_round },
    });
    if (exists) throw new AppError("برای این سازمان و دور قبلاً پکیج ساخته شده است", 409);

    await assertCentralWarehouse(tx, warehouse_id);
    const goods = await lockItemsGoods(tx, items);

    const pkg = await tx.packages.create({
      data: { name, organization_id, round: org.current_round, warehouse_id },
      select: summarySelect,
    });
    await tx.package_items.createMany({
      data: items.map((i) => ({ package_id: pkg.id, goods_id: i.goods_id, quantity: i.quantity })),
    });

    const calculation = await buildPacks(tx, {
      packageId: pkg.id,
      warehouseId: warehouse_id,
      items,
      goods,
      packCount: pack_count,
    });

    return { package: pkg, calculation };
  });
}

// قفل سازمان(ها) و سپس خود پکیج
async function lockPackageWithOrg(tx, packageId, extraOrgId) {
  const found = await tx.packages.findUnique({ where: { id: packageId } });
  if (!found) throw new AppError("پکیج یافت نشد", 404);

  const orgIds = [...new Set([found.organization_id, extraOrgId ?? found.organization_id])].sort((a, b) => a - b);
  const orgs = new Map();
  for (const id of orgIds) orgs.set(id, await locks.lockOrganization(tx, id));

  const pkg = await locks.lockPackage(tx, packageId);
  if (!pkg || pkg.organization_id !== found.organization_id) {
    throw new AppError("پکیج هم‌زمان تغییر کرد، دوباره تلاش کنید", 409);
  }

  const org = orgs.get(pkg.organization_id);
  assertOrganization(org);
  if (pkg.round !== org.current_round) {
    throw new AppError("دور سازمان این پکیج پایان یافته است", 400);
  }

  return { pkg, org, orgs };
}

async function increasePackage(packageId, packCount) {
  return runInTransaction(async (tx) => {
    const { pkg } = await lockPackageWithOrg(tx, packageId);
    await assertCentralWarehouse(tx, pkg.warehouse_id);

    const items = await tx.package_items.findMany({ where: { package_id: packageId } });
    const goods = await lockItemsGoods(tx, items);
    await locks.lockStock(tx, pkg.warehouse_id, packageId);

    const calculation = await buildPacks(tx, {
      packageId,
      warehouseId: pkg.warehouse_id,
      items,
      goods,
      packCount,
    });

    return { package_id: packageId, calculation };
  });
}

// آزادسازی کامل پکیج و پکیج‌بندی دوباره
async function repack(packageId, { name, organization_id, warehouse_id, pack_count, items }) {
  return runInTransaction(async (tx) => {
    const { pkg, org, orgs } = await lockPackageWithOrg(tx, packageId, organization_id);
    const target = orgs.get(organization_id);
    assertOrganization(target);

    if (org.distribution_started || target.distribution_started) {
      throw new AppError("امکان تغییر اقلام پکیج حین پخش وجود ندارد", 400);
    }
    if (organization_id !== pkg.organization_id) {
      const exists = await tx.packages.findFirst({
        where: { organization_id, round: target.current_round },
      });
      if (exists) throw new AppError("برای سازمان مقصد در دور فعلی پکیج وجود دارد", 409);
    }

    // قفل هر دو انبار به ترتیب id
    const warehouseIds = [...new Set([pkg.warehouse_id, warehouse_id])].sort((a, b) => a - b);
    for (const id of warehouseIds) await locks.lockWarehouse(tx, id);
    await assertCentralWarehouse(tx, pkg.warehouse_id);
    await assertCentralWarehouse(tx, warehouse_id);

    // اگر پکیج از این انبار خارج شده باشد، آزادسازی ناقص می‌شود
    const [elsewhere, delivered, aggregateDelivered, pending] = await Promise.all([
      tx.warehouse_packages.count({
        where: { package_id: packageId, warehouse_id: { not: pkg.warehouse_id }, quantity: { gt: 0 } },
      }),
      tx.deliveries.count({ where: { package_id: packageId } }),
      tx.aggregate_deliveries.count({ where: { package_id: packageId } }),
      tx.transfer_requests.count({ where: { package_id: packageId, status: "pending" } }),
    ]);
    if (elsewhere || delivered || aggregateDelivered || pending) {
      throw new AppError("این پکیج منتقل یا تحویل شده یا درخواست در انتظار دارد و قابل تغییر نیست", 400);
    }

    // آزادسازی
    const released = await locks.lockStock(tx, pkg.warehouse_id, packageId);
    const oldItems = await tx.package_items.findMany({ where: { package_id: packageId } });
    const allIds = [...new Set([...oldItems, ...items].map((i) => i.goods_id))];
    await locks.lockGoods(tx, allIds);

    if (released > 0) {
      for (const item of oldItems) {
        await tx.goods.update({
          where: { id: item.goods_id },
          data: { quantity: { increment: item.quantity * released } },
        });
      }
      await locks.addStock(tx, pkg.warehouse_id, packageId, -released);
      await tx.warehouse_charges.create({
        data: { warehouse_id: pkg.warehouse_id, package_id: packageId, quantity: -released },
      });
    }
    await tx.package_items.deleteMany({ where: { package_id: packageId } });

    // پکیج‌بندی دوباره
    const updated = await tx.packages.update({
      where: { id: packageId },
      data: { name, organization_id, round: target.current_round, warehouse_id },
      select: summarySelect,
    });
    await tx.package_items.createMany({
      data: items.map((i) => ({ package_id: packageId, goods_id: i.goods_id, quantity: i.quantity })),
    });
    const goods = await lockItemsGoods(tx, items);
    const calculation = await buildPacks(tx, {
      packageId,
      warehouseId: warehouse_id,
      items,
      goods,
      packCount: pack_count,
    });

    return { package: updated, released, calculation };
  });
}

async function listPackages({ page, limit }) {
  try {
    const [total, rows] = await Promise.all([
      prisma.packages.count(),
      prisma.packages.findMany({
        select: summarySelect,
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

async function findDetail(id) {
  try {
    return await prisma.packages.findUnique({
      where: { id },
      select: {
        ...summarySelect,
        package_items: {
          select: { quantity: true, goods: { select: { id: true, name: true } } },
        },
      },
    });
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { createPackage, increasePackage, repack, listPackages, findDetail };
