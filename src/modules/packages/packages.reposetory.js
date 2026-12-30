const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { runInTransaction, toAppError } = require("../../utils/transaction");
const locks = require("../../utils/locks");
const { calculatePacks, shortageText } = require("./packages.calculator");
const { logGoods, logPackage } = require("../../utils/history");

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

// قفل کالاها؛ همه باید متعلق به همان سازمان و دور باشند
async function lockItemsGoods(tx, items, scope) {
  const goods = await locks.lockGoods(tx, items.map((i) => i.goods_id));
  if (goods.length !== items.length) throw new AppError("برخی کالاها یافت نشدند", 404);
  if (scope && goods.some((g) => g.organization_id !== scope.organizationId || g.round !== scope.round)) {
    throw new AppError("فقط کالاهای همین سازمان و دور قابل انتخاب هستند", 400);
  }
  return goods;
}

const report = (calc) =>
  calc.sufficient ? "محصولات کافی" : `محصولات ناکافی - ${shortageText(calc.shortages)} کم است`;

// ساخت پک: کم کردن از کالا، اضافه به انبار، ثبت در تاریخچه‌ها
async function buildPacks(tx, { pkg, scope, warehouseId, items, goods, packCount, title }) {
  const calc = calculatePacks(items, goods, packCount);
  if (calc.built === 0) {
    throw new AppError(`موجودی برای ساخت حتی یک پک کافی نیست: ${shortageText(calc.shortages)}`, 400);
  }

  for (const item of items) {
    const amount = item.quantity * calc.built;
    const updated = await tx.goods.update({
      where: { id: item.goods_id },
      data: { quantity: { decrement: amount } },
    });
    await logGoods(tx, { goods: updated, ...scope, quantity: -amount, description: "در اثر ساخت پک این تعداد کم شد" });
  }

  await locks.addStock(tx, warehouseId, pkg.id, calc.built);
  await tx.warehouse_charges.create({
    data: { warehouse_id: warehouseId, package_id: pkg.id, quantity: calc.built },
  });
  await logPackage(tx, { pkg, ...scope, quantity: calc.built, description: `${title} - ${report(calc)}` });

  return calc;
}

async function createPackage({ name, organization_id, warehouse_id, items }) {
  return runInTransaction(async (tx) => {
    const org = await locks.lockOrganization(tx, organization_id);
    assertOrganization(org);
    const scope = { organizationId: organization_id, round: org.current_round };

    const exists = await tx.packages.findFirst({
      where: { organization_id, round: org.current_round },
    });
    if (exists) throw new AppError("برای این سازمان و دور قبلاً پکیج ساخته شده است", 409);

    const packCount = await tx.requests.count({ where: { organization_id, round: org.current_round } });
    if (!packCount) throw new AppError("برای این سازمان و دور درخواستی ثبت نشده است", 400);

    await assertCentralWarehouse(tx, warehouse_id);
    const goods = await lockItemsGoods(tx, items, scope);

    const pkg = await tx.packages.create({
      data: { name, organization_id, round: org.current_round, warehouse_id },
      select: summarySelect,
    });
    await tx.package_items.createMany({
      data: items.map((i) => ({ package_id: pkg.id, goods_id: i.goods_id, quantity: i.quantity })),
    });

    const calculation = await buildPacks(tx, {
      pkg, scope, warehouseId: warehouse_id, items, goods, packCount, title: "ساخت پک",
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
      pkg,
      scope: { organizationId: pkg.organization_id, round: pkg.round },
      warehouseId: pkg.warehouse_id,
      items,
      goods,
      packCount,
      title: "افزایش پک",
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

    const oldScope = { organizationId: pkg.organization_id, round: pkg.round };
    const scope = { organizationId: organization_id, round: target.current_round };

    if (released > 0) {
      for (const item of oldItems) {
        const amount = item.quantity * released;
        const returned = await tx.goods.update({
          where: { id: item.goods_id },
          data: { quantity: { increment: amount } },
        });
        await logGoods(tx, { goods: returned, ...oldScope, quantity: amount, description: "در اثر باز شدن پک این تعداد برگشت" });
      }
      await locks.addStock(tx, pkg.warehouse_id, packageId, -released);
      await tx.warehouse_charges.create({
        data: { warehouse_id: pkg.warehouse_id, package_id: packageId, quantity: -released },
      });
      await logPackage(tx, { pkg, ...oldScope, quantity: -released, description: "باز کردن پک برای تغییر اقلام" });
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
    const goods = await lockItemsGoods(tx, items, scope);
    const calculation = await buildPacks(tx, {
      pkg: updated,
      scope,
      warehouseId: warehouse_id,
      items,
      goods,
      packCount: pack_count,
      title: "ساخت دوباره پک",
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

const itemsSelect = { select: { quantity: true, goods: { select: { id: true, name: true } } } };

// پکیج و تاریخچه آن در دور فعلی سازمان
async function organizationPackage(organizationId, { page, limit }) {
  try {
    const organization = await prisma.organizations.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, current_round: true },
    });
    if (!organization) return null;

    const where = { organization_id: organizationId, round: organization.current_round };
    const [pkg, total, history] = await Promise.all([
      prisma.packages.findFirst({ where, select: { ...summarySelect, package_items: itemsSelect } }),
      prisma.package_history.count({ where }),
      prisma.package_history.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * limit, take: limit }),
    ]);
    return { organization, package: pkg, history, total };
  } catch (err) {
    throw toAppError(err);
  }
}

// موجودی پکیج دور فعلی سازمان در انبار خود انباردار
async function myStock(adminId, organizationId) {
  try {
    const [warehouse, organization] = await Promise.all([
      prisma.warehouses.findUnique({ where: { admin_id: adminId } }),
      prisma.organizations.findUnique({ where: { id: organizationId } }),
    ]);
    if (!warehouse || !organization) return null;

    const pkg = await prisma.packages.findFirst({
      where: { organization_id: organizationId, round: organization.current_round },
      select: { id: true, name: true, package_items: itemsSelect },
    });
    const stock = pkg
      ? await prisma.warehouse_packages.findUnique({
          where: { warehouse_id_package_id: { warehouse_id: warehouse.id, package_id: pkg.id } },
        })
      : null;

    return { package: pkg, quantity: stock?.quantity ?? 0 };
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { organizationPackage, myStock, createPackage, increasePackage, repack, listPackages, findDetail };
