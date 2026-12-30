
const AppError = require("../../config/AppErrore");
const prisma = require("../../config/db");  // ✅
const { runInTransaction } = require("../../utils/transaction");
const locks = require("../../utils/locks");

const codeVariants = (code) => [code, code.replace(/^0{1,2}/, "")];

/**
 * افزودن درخواست‌های جدید دور فعلی؛ کد ملی‌های موجود برگردانده می‌شوند
 * قفل سازمان مانع ثبت هم‌زمان دو رکورد تکراری می‌شود
 */
async function insertNewRequests({ organizationId, rows }) {
  return runInTransaction(async (tx) => {
    const org = await locks.lockOrganization(tx, organizationId);
    if (!org) throw new AppError("سازمان یافت نشد", 404);
    if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);

    const [existing, managers] = await Promise.all([
      tx.requests.findMany({
        where: { organization_id: org.id, round: org.current_round },
        select: { national_code: true },
      }),
      tx.organization_managers.findMany({ where: { organization_id: org.id } }),
    ]);
    const taken = new Set(existing.map((e) => e.national_code.padStart(10, "0")));
    const managerCodes = new Set(managers.map((m) => m.national_code));

    const duplicates = [];
    const data = [];
    for (const { row, ...person } of rows) {
      const code = person.national_code.padStart(10, "0");
      if (taken.has(code)) {
        duplicates.push({ row });
        continue;
      }
      taken.add(code);
      data.push({
        ...person,
        organization_id: org.id,
        round: org.current_round,
        is_manager: managerCodes.has(code),
        status: "pending",
      });
    }

    if (data.length) await tx.requests.createMany({ data });
    return { created: data.length, duplicates };
  });
}

async function disableReceive(organizationId, nationalCode) {
  return runInTransaction(async (tx) => {
    const org = await locks.lockOrganization(tx, organizationId, { share: true });
    if (!org) throw new AppError("سازمان یافت نشد", 404);
    if (!org.is_active) throw new AppError("سازمان غیرفعال است", 400);

    const found = await tx.requests.findFirst({
      where: { organization_id: org.id, round: org.current_round, national_code: { in: codeVariants(nationalCode) } },
      select: { id: true },
    });
    if (!found) throw new AppError("برای این کد ملی در دور فعلی سازمان درخواستی وجود ندارد", 404);

    await tx.$queryRaw`SELECT id FROM requests WHERE id = ${found.id} FOR UPDATE`;
    const request = await tx.requests.findUnique({ where: { id: found.id } });
    if (request.status === "delivered") throw new AppError("این شخص بسته را تحویل گرفته است", 400);
    if (!request.receive_package) throw new AppError("تحویل این شخص قبلاً غیرفعال شده است", 400);

    return tx.requests.update({
      where: { id: request.id },
      data: { receive_package: false, updated_at: new Date() },
    });
  });
}

/**
 * یافتن درخواست بر اساس شناسه
 */
async function findRequestById(id) {
  try{
  return await prisma.requests.findUnique({
    where: { id: Number(id) },
    include: {
      organization: true,
      delivery: true,
    },
  });
  }
  catch(err){
    throw new AppError(err.message , 500);
  }

}

/**
 * لیست درخواست‌ها با فیلتر و صفحه‌بندی
 */
async function listRequests({ organizationId, round, status, search, page = 1, limit = 50 }) {
  const where = {};

  if (organizationId) where.organization_id = Number(organizationId);
  if (round) where.round = Number(round);
  if (status) where.status = status;

  // جستجو بر اساس کد ملی، شماره تلفن، یا کد پرسنلی
  if (search) {
    where.OR = [
      { national_code: { contains: search } },
      { phone: { contains: search } },
      { personnel_code: { contains: search } },
    ];
  }

  const [total, requests] = await Promise.all([
    prisma.requests.count({ where }),
    prisma.requests.findMany({
      where,
      include: {
        organization: { select: { id: true, name: true, region: true } },
        delivery: { select: { is_delivered: true, delivery_type: true, delivered_at: true } },
      },
      orderBy: { created_at: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    requests,
  };
}

/**
 *    برای ثبت توسط شخص دیگری چک کردن وجود کد ملی در سازمان
 */
async function checkNationalCodeExists({ organizationId, nationalCode, excludeRequestId , round  }) {
  try{
    const where = {
    organization_id: Number(organizationId),
    national_code: nationalCode,
    round : round,
  };

  if (excludeRequestId) {
    where.id = { not: Number(excludeRequestId) };
  }

  const count = await prisma.requests.count({ where });
  return count > 0;
  }
  catch(err){
      throw new AppError(err.messaage , 500);
  }
  
}









///////admin reposetory




async function getOrganizationById(id) {
  try {
    return await prisma.organizations.findUnique({
      where: { id: Number(id) },
      select: { id: true, name: true, current_round: true, is_active: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * لیست درخواست‌های سازمان با pagination و search
 * @param {number} organizationId - شناسه سازمان
 * @param {number} round - دور فعلی سازمان
 * @param {object} filters - { search, page, limit }
 */
async function listRequests(organizationId, round, filters) {
  try {
    // تبدیل string به number (query params از string می‌آیند)
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 20;
    const search = filters.search;
    const skip = (page - 1) * limit;

    // شرط پایه: سازمان و دور
    const where = {
      organization_id: Number(organizationId),
      round: Number(round),
    };

    // جستجو در شماره تماس، کد ملی، شماره پرسنلی
    if (search && search.trim()) {
      const searchTerm = search.trim();
      where.OR = [
        { phone: { contains: searchTerm } },
        { national_code: { contains: searchTerm } },
        { personnel_code: { contains: searchTerm } },
      ];
    }

    // دریافت تعداد کل برای pagination
    const total = await prisma.requests.count({ where });

    // دریافت درخواست‌ها با تمام ستون‌های requests و deliveries (اگر موجود باشد)
    const requests = await prisma.requests.findMany({
      where,
      include: {
        deliveries: true, // تمام ستون‌های deliveries
      },
      orderBy: { id: "desc" },
      skip,
      take: limit,
    });

    return {
      requests,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}




/////////important very important : delivey


async function getRequestById(requestId, organizationId) {
  try {
    return await prisma.requests.findFirst({
      where: {
        id: Number(requestId),
        organization_id: Number(organizationId),
      },
      include: {
        deliveries: true, // چک کردن اینکه قبلاً تحویل داده شده یا نه
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * تحویل درخواست - با Transaction برای امنیت در برابر race condition
 * @param {object} data - اطلاعات تحویل
 * @returns {object} - رکورد delivery ایجاد شده
 */
async function markAsDelivered(data) {
  const { requestId, organizationId, adminId, deliveryType, recipientNationalCode, address, region, recipientFullname } = data;

  return runInTransaction(async (tx) => {
    // ترتیب قفل: سازمان -> درخواست -> انبار -> موجودی انبار
    const org = await locks.lockOrganization(tx, Number(organizationId), { share: true });
    if (!org || !org.is_active) throw new AppError("سازمان یافت نشد یا غیرفعال است", 400);
    if (!org.distribution_started) throw new AppError("پخش این سازمان هنوز شروع نشده است", 400);

    await tx.$queryRaw`SELECT id FROM requests WHERE id = ${Number(requestId)} FOR UPDATE`;
    const request = await tx.requests.findUnique({
      where: { id: Number(requestId) },
      include: { deliveries: true },
    });

    if (!request || request.organization_id !== org.id) throw new AppError("درخواست یافت نشد", 404);
    if (request.status === "delivered" || request.deliveries) {
      throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
    }
    if (request.round !== org.current_round) throw new AppError("دور این درخواست به پایان رسیده است", 400);

    if (!request.receive_package) throw new AppError("امکان ثبت تحویل برای این شخص وجود ندارد", 400);

    const own = await tx.warehouses.findUnique({ where: { admin_id: Number(adminId) } });
    if (!own) throw new AppError("برای این کاربر انباری تعریف نشده است", 403);
    const warehouse = await locks.lockWarehouse(tx, own.id, { share: true });
    if (!warehouse.is_active) throw new AppError("انبار غیرفعال است", 400);

    const pkg = await tx.packages.findFirst({
      where: { organization_id: org.id, round: request.round },
    });
    if (!pkg) throw new AppError("برای این سازمان و دور پکیجی ساخته نشده است", 400);

    const stock = await locks.lockStock(tx, warehouse.id, pkg.id);
    if (stock < 1) throw new AppError("موجودی این پکیج در انبار شما تمام شده است", 400);
    await locks.addStock(tx, warehouse.id, pkg.id, -1);

    const delivery = await tx.deliveries.create({
      data: {
        request_id: request.id,
        admin_id: Number(adminId),
        warehouse_id: warehouse.id,
        package_id: pkg.id,
        delivery_type: deliveryType,
        recipient_national_code: recipientNationalCode || null,
        recipient_fullname: recipientFullname || null,
        is_delivered: true,
        delivered_at: new Date(),
        address: address || null,
        region: region || null,
        delivery_time: new Date(),
      },
    });

    await tx.requests.update({
      where: { id: request.id },
      data: { status: "delivered", updated_at: new Date() },
    });

    return { delivery, packageName: pkg.name, warehouseName: warehouse.name };
  });
}

async function findPersonByNationalCode({ organizationId, round, nationalCode }) {
  try {
    return await prisma.requests.findFirst({
      where: {
        organization_id: Number(organizationId),
        round,
        // کدهایی که بدون صفر ابتدایی ذخیره شده‌اند
        national_code: { in: [nationalCode, nationalCode.replace(/^0{1,2}/, "")] },
      },
      select: { first_name: true, last_name: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}



module.exports = {
  insertNewRequests,
  disableReceive,
  findPersonByNationalCode,
  findRequestById,
  listRequests,
  checkNationalCodeExists,
    getOrganizationById,
  listRequests,
  getRequestById,
  markAsDelivered,
};