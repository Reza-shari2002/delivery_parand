const { toJalaliString } = require("../../utils/jalali");

// تاریخ میلادی به وقت تهران (YYYY-MM-DD)
const tehranDate = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(date);

// متن پیامک تحویل
function buildDeliveryMessage({ lastName, packageName, warehouseName, deliveredAt, recipientFullname }) {
  const receiver = recipientFullname
    ? `توسط آقا/خانم ${recipientFullname} تحویل گردید.`
    : "توسط جنابعالی دریافت گردید.";

  // اگر نام پکیج خودش با «پکیج» شروع شود، تکرار نشود
  const title = packageName.startsWith("پکیج") ? packageName : `پکیج ${packageName}`;

  return `آقا/خانم ${lastName}\n${title} در تاریخ ${toJalaliString(tehranDate(deliveredAt))} از انبار ${warehouseName} ${receiver}`;
}

module.exports = { buildDeliveryMessage };
