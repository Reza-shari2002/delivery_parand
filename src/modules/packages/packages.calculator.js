/**
 * ماژول محاسبه‌گر: با موجودی فعلی چند پک می‌شود ساخت
 * @param {Array} items  [{ goods_id, quantity }]  تعداد هر قلم در یک پک
 * @param {Array} goods  [{ id, name, quantity }]  موجودی کالاها
 * @param {number} requested  تعداد پک درخواستی
 */
function calculatePacks(items, goods, requested) {
  const stock = new Map(goods.map((g) => [g.id, g]));
  let built = requested;
  const shortages = [];

  for (const item of items) {
    const g = stock.get(item.goods_id);
    const available = Number(g.quantity);
    const needed = item.quantity * requested;

    built = Math.min(built, Math.floor(available / item.quantity));

    if (needed > available) {
      shortages.push({ goods_id: g.id, name: g.name, needed, available, missing: needed - available });
    }
  }

  return { sufficient: shortages.length === 0, requested, built, shortages };
}

const shortageText = (shortages) => shortages.map((s) => `${s.name} ${s.missing} عدد`).join("، ");

module.exports = { calculatePacks, shortageText };
