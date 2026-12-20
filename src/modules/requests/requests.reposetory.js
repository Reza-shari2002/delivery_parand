
const AppError = require("../../config/AppErrore");
const prisma = require("../../config/db");  // ✅

/**
 * یافتن درخواست‌ها بر اساس کدهای ملی
 * @param {Object} params
 * @param {number} params.organizationId
 * @param {number} params.round
 * @param {string[]} params.nationalCodes
 */
async function findRequestsByNationalCodes({ organizationId, round, nationalCodes }) {
  try {

    console.log('hello');
    return await prisma.requests.findMany({
      where: {
        organization_id: organizationId,
        round: round,
        national_code: {
          in: nationalCodes,
        },
      },
      select: {
        id: true,
        national_code: true,
        personnel_code: true,
        first_name: true,
        last_name: true,
        phone: true,
        contractor: true,
        status: true,
      },
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * یافتن درخواست‌ها بر اساس شماره تلفن‌ها (در کل سیستم)
 * @param {Object} params
 * @param {string[]} params.phones
 */
async function findRequestsByPhones({ phones }) {
  try {
    return await prisma.requests.findMany({
      where: {
        phone: {
          in: phones,
        },
      },
      select: {
        id: true,
        phone: true,
        national_code: true,
        organization_id: true,
      },
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }

}

/**
 * اعمال import (ایجاد و به‌روزرسانی دسته‌ای)
 * @param {Object} params
 * @param {Array} params.toCreate - لیست رکوردهای جدید
 * @param {Array} params.toUpdate - لیست رکوردهای به‌روزرسانی
 */
async function applyImport({ toCreate, toUpdate }) {
  try {
    return await prisma.$transaction(async (tx) => {
      // 1. ایجاد درخواست‌های جدید
      if (toCreate.length > 0) {
        await tx.requests.createMany({
          data: toCreate,
          skipDuplicates: true,
        });
      }

      // 2. به‌روزرسانی درخواست‌های موجود
      if (toUpdate.length > 0) {
        for (const item of toUpdate) {
          await tx.requests.update({
            where: { id: item.id },
            data: item.data,
          });
        }
      }

      return {
        created: toCreate.length,
        updated: toUpdate.length,
      };
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }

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
  const {
    requestId,
    organizationId,
    round,
    adminId,
    deliveryType,
    recipientNationalCode,
    address,
    region,
  } = data;

  try {
    // استفاده از Transaction برای atomicity
    const result = await prisma.$transaction(async (tx) => {
      // 1. چک مجدد وضعیت درخواست (در transaction)
      const request = await tx.requests.findUnique({
        where: { id: Number(requestId) },
        include: { deliveries: true },
      });

      if (!request) {
        throw new AppError("درخواست یافت نشد", 404);
      }

      if (request.status === "delivered") {
        throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
      }

      if (request.deliveries) {
        throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
      }

      // 2. ایجاد رکورد delivery
      const delivery = await tx.deliveries.create({
        data: {
          request_id: Number(requestId),
          admin_id: Number(adminId),
          delivery_type: deliveryType,
          recipient_national_code: recipientNationalCode || null,
          is_delivered: true,
          delivered_at: new Date(),
          address: address || null,
          region: region || null,
          delivery_time: new Date(),
        },
      });

      // 3. تغییر وضعیت درخواست به delivered
      await tx.requests.update({
        where: { id: Number(requestId) },
        data: {
          status: "delivered",
          updated_at: new Date(),
        },
      });

      // 4. کاهش موجودی تمام محصولات سازمان در دور فعلی
      await tx.products.updateMany({
        where: {
          organization_id: Number(organizationId),
          round: Number(round),
          quantity_remaining: { gt: 0 }, // فقط اگر موجودی داشته باشه
        },
        data: {
          quantity_remaining: { decrement: 1 },
          updated_at: new Date(),
        },
      });

      return delivery;
    });

    return result;
  } catch (err) {
    // اگر خطای Unique constraint باشه (برای جلوگیری از duplicate)
    if (err.code === "P2002") {
      throw new AppError("این درخواست قبلاً تحویل داده شده است", 400);
    }
    throw err;
  }
}




module.exports = {
  findRequestsByNationalCodes,
  findRequestsByPhones,
  applyImport,
  findRequestById,
  listRequests,
  checkNationalCodeExists,
    getOrganizationById,
  listRequests,
  getRequestById,
  markAsDelivered,
};