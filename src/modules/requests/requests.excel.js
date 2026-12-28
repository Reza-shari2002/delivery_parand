const ExcelJS = require("exceljs");
const AppError = require("../../config/AppErrore");
const { normalizeText, normalizeDigits } = require("../../utils/text");

const MAX_ROWS = 8000;

function cellInfo(cell) {
  const v = cell.value;

  if (v === null || v === undefined) return { text: "", isNumber: false };
  if (typeof v === "number") return { text: String(v), isNumber: true };
  if (typeof v === "string") return { text: v, isNumber: false };

  if (typeof v === "object") {
    if (Array.isArray(v.richText)) {
      return { text: v.richText.map((t) => t.text).join(""), isNumber: false };
    }
    if (v.result !== undefined && v.result !== null) {
      return { text: String(v.result), isNumber: typeof v.result === "number" };
    }
    if (v.text) return { text: String(v.text), isNumber: false };
  }

  return { text: String(v), isNumber: false };
}

async function readSheetRows(buffer) {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch (err) {
    throw new AppError("فایل اکسل نامعتبر یا خراب است", 400);
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new AppError("فایل اکسل صفحه‌ای ندارد", 400);
  }

  const rows = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    // ستون‌ها: ردیف(1), شماره پرسنلی(2), نام(3), نام خانوادگی(4), 
    //         محل خدمت(5), پیمانکار(6), شماره تلفن(7), شماره ملی(8)
    rows.push({
      rowNumber,
      cells: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => cellInfo(row.getCell(i))),
    });
  });

  return rows;
}

/**
 * نرمال‌سازی کد ملی
 * - اعداد فارسی/عربی به انگلیسی تبدیل می‌شود
 * - فقط ارقام نگه داشته می‌شود
 * - اگر عدد باشد و کمتر از 10 رقم، با صفر پر می‌شود
 * - کد ملی می‌تواند 8 تا 10 رقمی باشد
 */
function normalizeNationalCode(cell) {
  let digits = normalizeDigits(cell.text).replace(/\D/g, "");
  
  // اگر عدد باشد و کمتر از 10 رقم، با صفر پر می‌شود
  if (cell.isNumber && digits.length < 10) {
    digits = digits.padStart(10, "0");
  }
  
  return digits;
}

/**
 * نرمال‌سازی کد پرسنلی
 * - فقط ارقام نگه داشته می‌شود
 * - محدودیت طول ندارد
 */
function normalizePersonnelCode(cell) {
  const digits = normalizeDigits(cell.text).replace(/\D/g, "");
  return digits;
}



/**
 * نرمال‌سازی شماره تلفن
 */
function normalizePhone(cell) {
  let digits = normalizeDigits(cell.text).replace(/\D/g, "");

  // حذف پیش‌شماره بین‌المللی
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2);
  else if (digits.length === 10 && digits.startsWith("9")) digits = "0" + digits;

  return digits;
}

/**
 * پارس فایل اکسل درخواست‌ها
 * @param {Buffer} buffer - محتوای فایل اکسل
 * @returns {Promise<{totalRows: number, rows: Array, errors: Array}>}
 */
async function parseRequestsFile(buffer) {
  const rawRows = await readSheetRows(buffer);

  if (rawRows.length > MAX_ROWS + 1) {
    throw new AppError(`تعداد ردیف‌های فایل نباید بیشتر از ${MAX_ROWS} باشد`, 400);
  }

  // فیلتر ردیف‌های خالی
  const dataRows = rawRows.filter((r) => r.cells.some((c) => c.text.trim() !== ""));

  // حذف ردیف هدر (اگر وجود داشته باشد)
  if (dataRows.length > 0) {
    const firstCellText = normalizeDigits(dataRows[0].cells[0].text);
    // اگر ستون اول عدد نباشد، احتمالا هدر است
    if (/[^\d\s]/.test(firstCellText)) {
      dataRows.shift();
    }
  }

  if (dataRows.length === 0) {
    throw new AppError("فایل اکسل خالی است یا ردیف داده‌ای ندارد", 400);
  }

  const rows = [];
  const errors = [];
  const seenCodes = new Map(); // برای چک تکراری بودن کد ملی
  const seenPhones = new Map(); // برای چک تکراری بودن شماره تلفن

  for (const r of dataRows) {
    // ستون‌ها: 0=ردیف, 1=شماره پرسنلی, 2=نام, 3=نام خانوادگی, 
    //         4=محل خدمت, 5=پیمانکار, 6=شماره تلفن, 7=شماره ملی
    const [
      rowNumCell,
      personnelCell,
      firstNameCell,
      lastNameCell,
      serviceLocationCell,
      contractorCell,
      phoneCell,
      nationalCodeCell,
    ] = r.cells;

    const personnel_code = normalizePersonnelCode(personnelCell);
    const first_name = normalizeText(firstNameCell.text);
    const last_name = normalizeText(lastNameCell.text);
    const national_code = normalizeNationalCode(nationalCodeCell);
    const phone = normalizePhone(phoneCell);
    const contractor = normalizeText(contractorCell.text) || null; // nullable
    const service_location = normalizeText(serviceLocationCell.text) || null;

    let reason = null;

    // اعتبارسنجی فیلدها
    if (!personnel_code || personnel_code.length > 100) {
      reason = "شماره پرسنلی خالی یا بیش از ۱۰۰ کاراکتر است";
    } else if (!first_name || first_name.length > 100) {
      reason = "نام خالی یا بیش از ۱۰۰ کاراکتر است";
    } else if (!last_name || last_name.length > 100) {
      reason = "نام خانوادگی خالی یا بیش از ۱۰۰ کاراکتر است";
    } else if (!/^\d{8,10}$/.test(national_code)) {
      reason = "کد ملی باید ۸ تا ۱۰ رقم باشد";
    } else if (!/^09\d{9}$/.test(phone)) {
      reason = "شماره موبایل نامعتبر است (باید ۱۱ رقم و با ۰۹ شروع شود)";
    } else if (service_location && service_location.length > 150) {
      reason = "محل خدمت بیش از ۱۵۰ کاراکتر است";
    } else if (contractor && contractor.length > 100) {
      reason = "نام پیمانکار بیش از ۱۰۰ کاراکتر است";
    } else if (seenCodes.has(national_code)) {
      reason = `کد ملی در ردیف ${seenCodes.get(national_code)} هم آمده است`;
    } else if (seenPhones.has(phone)) {
      reason = `شماره موبایل در ردیف ${seenPhones.get(phone)} هم آمده است`;
    }

    if (reason) {
      errors.push({ row: r.rowNumber, reason });
      continue;
    }

    // ثبت کد ملی و شماره تلفن برای چک تکراری
    seenCodes.set(national_code, r.rowNumber);
    seenPhones.set(phone, r.rowNumber);

    rows.push({
      row: r.rowNumber,
      personnel_code,
      first_name,
      last_name,
      national_code,
      phone,
      contractor,
      service_location,
    });
  }

  return { totalRows: dataRows.length, rows, errors };
}

module.exports = { parseRequestsFile };