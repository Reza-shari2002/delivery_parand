const AppError = require("../../config/AppErrore");
const locks = require("../../utils/locks");

/**
 * شروط مشترک جابه‌جایی (درخواست، پذیرش، شارژ و برگشت انبار تجمیعی)
 * همه ردیف‌های مرتبط تا پایان تراکنش قفل می‌مانند
 * @param {number} needed  تعدادی که باید در انبار مبدا موجود باشد
 */
async function assertTransferable(tx, { sourceId, destinationId, packageId, needed }) {
  if (sourceId === destinationId) throw new AppError("انبار مبدا و مقصد نباید یکی باشند", 400);

  const found = await tx.packages.findUnique({ where: { id: packageId } });
  if (!found) throw new AppError("پکیج یافت نشد", 404);

  const org = await locks.lockOrganization(tx, found.organization_id, { share: true });
  const pkg = await locks.lockPackage(tx, packageId, { share: true });
  if (!pkg || pkg.organization_id !== org.id) {
    throw new AppError("پکیج هم‌زمان تغییر کرد، دوباره تلاش کنید", 409);
  }

  // قفل انبارها به ترتیب id
  const warehouses = {};
  for (const id of [sourceId, destinationId].sort((a, b) => a - b)) {
    warehouses[id] = await locks.lockWarehouse(tx, id);
  }
  const source = warehouses[sourceId];
  const destination = warehouses[destinationId];

  if (!source) throw new AppError("انبار مبدا یافت نشد", 404);
  if (!destination) throw new AppError("انبار مقصد یافت نشد", 404);
  if (!source.is_active || !destination.is_active) throw new AppError("انبار مبدا یا مقصد غیرفعال است", 400);
  if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);
  if (pkg.round !== org.current_round) throw new AppError("دور سازمان این پکیج پایان یافته است", 400);
  if (!org.distribution_started) throw new AppError("پخش این سازمان هنوز شروع نشده است", 400);

  const stock = await locks.lockStock(tx, sourceId, packageId);
  if (stock < needed) throw new AppError(`موجودی انبار مبدا کافی نیست (موجودی: ${stock})`, 400);

  return { source, destination, pkg, org };
}

module.exports = { assertTransferable };
