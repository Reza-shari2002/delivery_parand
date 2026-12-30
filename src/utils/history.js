// ثبت تاریخچه تغییرات کالا و پکیج (داخل همان تراکنش)
function logGoods(tx, { goods, organizationId, round, quantity, description }) {
  return tx.goods_history.create({
    data: { goods_id: goods.id, goods_name: goods.name, organization_id: organizationId, round, quantity, description },
  });
}

function logPackage(tx, { pkg, organizationId, round, quantity, description }) {
  return tx.package_history.create({
    data: { package_id: pkg.id, package_name: pkg.name, organization_id: organizationId, round, quantity, description },
  });
}

module.exports = { logGoods, logPackage };
