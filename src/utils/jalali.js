const jalaali = require("jalaali-js");

// ورودی: تاریخ میلادی YYYY-MM-DD ← خروجی: شمسی YYYY/MM/DD
function toJalaliString(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const { jy, jm, jd } = jalaali.toJalaali(y, m, d);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

module.exports = { toJalaliString };