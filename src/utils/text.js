const EN = "0123456789";

// ارقام فارسی و عربی را انگلیسی می‌کند
function normalizeDigits(str) {
  return String(str ?? "")
    .replace(/[۰-۹]/g, (d) => EN[d.charCodeAt(0) - 0x06f0])
    .replace(/[٠-٩]/g, (d) => EN[d.charCodeAt(0) - 0x0660]);
}

// ی و ک عربی را فارسی می‌کند و فاصله‌های اضافه را برمی‌دارد
function normalizeText(str) {
  return String(str ?? "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim();
}

module.exports = { normalizeDigits, normalizeText };