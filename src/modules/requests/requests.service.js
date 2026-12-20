const { parseRequestsFile } = require("./requests.excel");
const AppError = require("../../config/AppErrore");
const logger = require("../../config/logger");
const repoOrganization = require("../organizations/organizations.reposetory");
const repo = require("./requests.reposetory");
const { sendResultMessage } = require("../notification/notification.service")
const MAX_REPORTED_ERRORS = 200;


/**
 * سرویس وارد کردن درخواست‌ها از فایل اکسل
 * @param {Object} params
 * @param {number} params.adminId - شناسه ادمین
 * @param {number} params.organizationId - شناسه سازمان
 * @param {Buffer} params.fileBuffer - محتوای فایل اکسل
 * @returns {Promise<Object>} - گزارش نتیجه import
 */
async function importRequestsFileService({ adminId, organizationId, fileBuffer }) {
  // 1. چک کردن وجود سازمان
  const org = await repoOrganization.findOrganizationById(organizationId);
  if (!org) {
    throw new AppError("سازمان یافت نشد", 404);
  }
  // 2. چک کردن فعال بودن سازمان
  if (!org.is_active) {
    throw new AppError("سازمان غیرفعال است", 400);
  }

  // 3. پارس کردن فایل اکسل
  const parsed = await parseRequestsFile(fileBuffer);
  // 4. وارد کردن داده‌های پارس شده
  const report = await importParsedRequests({
    organizationId: org.id,
    currentRound: org.current_round,
    parsed,
  });

  logger.info("requests imported by admin", {
    adminId,
    organizationId: org.id,
    round: org.current_round,
    created: report.created,
    updated: report.updated,
    errors: report.error_count,
  });

  return report;
}

/**
 * وارد کردن داده‌های پارس شده به دیتابیس
 */
async function importParsedRequests({ organizationId, currentRound, parsed }) {
  const orgId = Number(organizationId);
  const { rows, errors, totalRows } = parsed;
  // 1. یافتن درخواست‌های موجود بر اساس کد ملی (در همین سازمان و دور)
  const existingByNationalCode = await repo.findRequestsByNationalCodes({
    organizationId: orgId,
    round: currentRound,
    nationalCodes: rows.map((r) => r.national_code),
  });


  // 2. یافتن شماره تلفن‌های تکراری (در کل سیستم)
  const phoneOwners = await repo.findRequestsByPhones({
    phones: rows.map((r) => r.phone),
  });

  // ایجاد Map برای دسترسی سریع
  const existingMap = new Map(existingByNationalCode.map((m) => [m.national_code, m]));
  const phoneOwnersMap = new Map(phoneOwners.map((m) => [m.phone, m]));

  const toCreate = [];
  const toUpdate = [];
  const allErrors = [...errors];
  let unchanged = 0;

  for (const r of rows) {
    const existing = existingMap.get(r.national_code);
    const owner = phoneOwnersMap.get(r.phone);

    // بررسی: آیا این شماره تلفن برای شخص دیگری ثبت شده؟
    if (owner && !(existing && owner.id === existing.id)) {
      allErrors.push({
        row: r.row,
        reason: "این شماره موبایل برای فرد دیگری ثبت شده است",
      });
      continue;
    }

    // اگر درخواست وجود نداشت: ایجاد جدید
    if (!existing) {
      toCreate.push({
        organization_id: orgId,
        round: currentRound,
        personnel_code: r.personnel_code,
        first_name: r.first_name,
        last_name: r.last_name,
        national_code: r.national_code,
        phone: r.phone,
        contractor: r.contractor,
        status: "pending",
      });
    }
    // اگر درخواست وجود داشت و اطلاعات تغییر کرده: به‌روزرسانی
    else if (
      existing.personnel_code !== r.personnel_code ||
      existing.first_name !== r.first_name ||
      existing.last_name !== r.last_name ||
      existing.phone !== r.phone ||
      existing.contractor !== r.contractor
    ) {
      toUpdate.push({
        id: existing.id,
        data: {
          personnel_code: r.personnel_code,
          first_name: r.first_name,
          last_name: r.last_name,
          phone: r.phone,
          contractor: r.contractor,
        },
      });
    }
    // اگر هیچ تغییری نکرده: بدون تغییر
    else {
      unchanged += 1;
    }
  }

  // 3. اعمال تغییرات در دیتابیس
  await repo.applyImport({ toCreate, toUpdate });

  // 4. مرتب‌سازی خطاها بر اساس شماره ردیف
  allErrors.sort((a, b) => a.row - b.row);

  logger.info("requests import completed", {
    organizationId: orgId,
    round: currentRound,
    created: toCreate.length,
    updated: toUpdate.length,
    unchanged,
    errors: allErrors.length,
  });

  return {
    total_rows: totalRows,
    created: toCreate.length,
    updated: toUpdate.length,
    unchanged,
    error_count: allErrors.length,
    errors: allErrors.slice(0, MAX_REPORTED_ERRORS),
  };
}






/////admin service



async function listRequests(organizationId, filters) {
  // بررسی وجود سازمان و دریافت دور فعلی
  const org = await repo.getOrganizationById(organizationId);

  if (!org) {
    throw new AppError("سازمان یافت نشد", 404);
  }

  if (!org.is_active) {
    throw new AppError("این سازمان غیرفعال است", 400);
  }

  // دریافت لیست درخواست‌ها
  const result = await repo.listRequests(org.id, org.current_round, filters);

  return {
    organization_id: org.id,
    organization_name: org.name,
    current_round: org.current_round,
    ...result,
  };
}

async function markRequestAsDelivered(organizationId, requestId, deliveryData, adminId) {
  try {
    const organization = await repo.getOrganizationById(organizationId);

    if (!organization) {
      throw new AppError("سازمان یافت نشد", 404);
    }

    if (!organization.is_active) {
      throw new AppError("این سازمان غیرفعال است", 400);
    }

    const request = await repo.getRequestById(requestId, organizationId);

    if (!request) {
      throw new AppError("درخواست یافت نشد", 404);
    }

    if (request.status === "delivered") {
      throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
    }

    if (request.deliveries) {
      throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
    }

    if (request.round !== organization.current_round) {
      throw new AppError("دور این درخواست به پایان رسیده است", 400);
    }

    const delivery = await repo.markAsDelivered({
      requestId,
      organizationId,
      round: organization.current_round,
      adminId,
      deliveryType: deliveryData.delivery_type,
      recipientNationalCode: deliveryData.recipient_national_code,
      address: deliveryData.address,
      region: deliveryData.region,
    });

    const message = `بسته شما با موفقیت تحویل داده شد.\nسازمان: ${organization.name}\nدور: ${organization.current_round}`;
    await sendResultMessage(request.phone, message);

    return {
      delivery,
      request: {
        id: request.id,
        personnel_code: request.personnel_code,
        full_name: `${request.first_name} ${request.last_name}`,
        phone: request.phone,
      },
    };
  } catch (err) {
    throw err;
  }
}




module.exports = {
  importRequestsFileService,
  importParsedRequests,
  listRequests,
  markRequestAsDelivered
};