const AppError = require("../../config/AppErrore");
const repo = require("./organizations.reposetory");

/** لیست سازمانها */
async function listOrganizationsService(query) {
  const { isActive, region, page = 1, limit = 50 } = query;

  const isActiveBool =
    isActive === "true" ? true : isActive === "false" ? false : undefined;

  return repo.listOrganizations({
    isActive: isActiveBool,
    region,
    page: Number(page),
    limit: Number(limit),
  });
}

/** جزئیات یک سازمان + آمار */
async function getOrganizationService(id) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);

  const stats = await repo.getOrganizationStats(id);
  return { ...org, stats };
}

/** افزودن سازمان */
async function createOrganizationService(data) {
  const { name, region, current_round } = data;

  if (!name || !name.trim()) throw new AppError("نام سازمان الزامی است", 400);
  if (!region || !region.trim()) throw new AppError("منطقه الزامی است", 400);

  const exists = await repo.checkOrganizationNameExists({ name: name.trim() });
  if (exists) throw new AppError("سازمانی با این نام قبلاً ثبت شده است", 409);

  return repo.createOrganization({
    name: name.trim(),
    region: region.trim(),
    current_round: current_round || 1,
    is_active: true,
  });
}

/** ویرایش اطلاعات سازمان (نام/منطقه) */
async function updateOrganizationService(id, data) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);

  const payload = {};

  if (data.name !== undefined) {
    const name = data.name.trim();
    if (!name) throw new AppError("نام سازمان نمیتواند خالی باشد", 400);

    const exists = await repo.checkOrganizationNameExists({
      name,
      excludeOrgId: id,
    });
    if (exists) throw new AppError("سازمانی با این نام قبلاً ثبت شده است", 409);

    payload.name = name;
  }

  if (data.region !== undefined) {
    if (!data.region.trim()) throw new AppError("منطقه نمیتواند خالی باشد", 400);
    payload.region = data.region.trim();
  }

  if (Object.keys(payload).length === 0)
    throw new AppError("دادهای برای بهروزرسانی ارسال نشده است", 400);

  return repo.updateOrganization(id, payload);
}

/** غیرفعال کردن سازمان */
async function deactivateOrganizationService(id) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("سازمان از قبل غیرفعال است", 400);

  return repo.deactivateOrganization(id);
}

/** فعال کردن سازمان */
async function activateOrganizationService(id) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (org.is_active) throw new AppError("سازمان از قبل فعال است", 400);

  return repo.updateOrganization(id, { is_active: true });
}

/**
 * تغییر دور سازمان
 * @param {number} id
 * @param {Object} body - { mode: "increment" } یا { current_round: 5 }
 */
async function changeRoundService(id, body) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);

  // حالت 1: افزایش یک مرحلهای
  if (body.mode === "increment" || body.increment === true) {
    return repo.incrementRound(id);
  }

  // حالت 2: تنظیم مقدار مشخص
  const newRound = Number(body.current_round);
  if (!Number.isInteger(newRound) || newRound < 1)
    throw new AppError("شماره دور باید عدد صحیح بزرگتر از 0 باشد", 400);

  if (newRound === org.current_round)
    throw new AppError("شماره دور جدید با دور فعلی یکسان است", 400);

  return repo.updateOrganization(id, { current_round: newRound });
}

/** شروع یا توقف پخش سازمان */
async function setDistributionService(id, started) {
  const org = await repo.findOrganizationById(id);
  if (!org) throw new AppError("سازمان یافت نشد", 404);
  if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);

  return repo.updateOrganization(id, { distribution_started: started });
}

module.exports = {
  setDistributionService,
  listOrganizationsService,
  getOrganizationService,
  createOrganizationService,
  updateOrganizationService,
  deactivateOrganizationService,
  activateOrganizationService,
  changeRoundService,
};
