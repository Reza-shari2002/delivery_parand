// قفل‌های سطح ردیف. ترتیب قفل‌گذاری در همه تراکنش‌ها یکسان است (جلوگیری از deadlock):
// سازمان -> پکیج -> انبار (به ترتیب id) -> موجودی انبار-پکیج -> کالا (به ترتیب id)
// LOCK IN SHARE MODE هم در MySQL و هم در MariaDB کار می‌کند.
const { Prisma } = require("@prisma/client");

const mode = (share) => (share ? Prisma.sql`LOCK IN SHARE MODE` : Prisma.sql`FOR UPDATE`);

async function lockOrganization(tx, id, { share = false } = {}) {
  const rows = await tx.$queryRaw`SELECT id, name, is_active, current_round, distribution_started
    FROM organizations WHERE id = ${id} ${mode(share)}`;
  return rows[0] || null;
}

async function lockPackage(tx, id, { share = false } = {}) {
  const rows = await tx.$queryRaw`SELECT id, organization_id, round, name, warehouse_id
    FROM packages WHERE id = ${id} ${mode(share)}`;
  return rows[0] || null;
}

async function lockWarehouse(tx, id, { share = false } = {}) {
  const rows = await tx.$queryRaw`SELECT id, name, type, is_active, admin_id
    FROM warehouses WHERE id = ${id} ${mode(share)}`;
  return rows[0] || null;
}

// موجودی یک پکیج در یک انبار (اگر ردیف نباشد صفر)
async function lockStock(tx, warehouseId, packageId) {
  const rows = await tx.$queryRaw`SELECT quantity FROM warehouse_packages
    WHERE warehouse_id = ${warehouseId} AND package_id = ${packageId} FOR UPDATE`;
  return rows[0] ? Number(rows[0].quantity) : 0;
}

// افزایش (یا کاهش) موجودی؛ اگر ردیف نباشد ساخته می‌شود
async function addStock(tx, warehouseId, packageId, delta) {
  if (delta >= 0) {
    await tx.$executeRaw`INSERT INTO warehouse_packages (warehouse_id, package_id, quantity)
      VALUES (${warehouseId}, ${packageId}, ${delta})
      ON DUPLICATE KEY UPDATE quantity = quantity + ${delta}, updated_at = CURRENT_TIMESTAMP`;
    return;
  }
  await tx.warehouse_packages.update({
    where: { warehouse_id_package_id: { warehouse_id: warehouseId, package_id: packageId } },
    data: { quantity: { decrement: -delta } },
  });
}

async function lockGoods(tx, ids) {
  return tx.$queryRaw`SELECT id, name, quantity, organization_id, round FROM goods
    WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
}

module.exports = { lockOrganization, lockPackage, lockWarehouse, lockStock, addStock, lockGoods };
