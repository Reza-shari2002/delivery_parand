const { weekdays } = require("jalali-moment");

// تاریخ امروز به وقت تهران به شکل YYYY-MM-DD
function todayTehranString() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date());
}

function toDateOnly(str) {
  return new Date(`${str}T00:00:00.000Z`);
}

function dateToString(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(str, days) {
  const d = toDateOnly(str);
  d.setUTCDate(d.getUTCDate() + days);
  return dateToString(d);
}

// تاریخ‌های غیرواقعی مثل 2026-02-31 را رد می‌کند
function isValidDateString(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = toDateOnly(str);
  return !Number.isNaN(d.getTime()) && dateToString(d) === str;
}



const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

// شروع روز تهرانی (ایران ساعت تابستانی ندارد؛ همیشه +03:30)
function tehranDayStart(str) {
  return new Date(`${str}T00:00:00+03:30`);
}

function diffDays(fromStr, toStr) {
  return Math.round((toDateOnly(toStr) - toDateOnly(fromStr)) / 86400000);
}

function getWeekday(str) {
  return WEEKDAYS[toDateOnly(str).getUTCDay()];
}
module.exports = { todayTehranString, toDateOnly, dateToString, addDays, isValidDateString , tehranDayStart , diffDays , getWeekday , dateToString , WEEKDAYS };