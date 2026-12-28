const AppError = require("../../config/AppErrore");
const prisma = require("../../config/db");

/**
 * Repository برای مدیریت سازمان‌ها (Organizations)
 */

/**
 * یافتن سازمان بر اساس شناسه
 */
async function findOrganizationById(id) {
  try {
    return await prisma.organizations.findUnique({
      where: { id: Number(id) },
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * لیست تمام سازمان‌ها
 */
async function listOrganizations({ isActive, region, page = 1, limit = 50 }) {
  try {
    const where = {};

    if (typeof isActive === "boolean") where.is_active = isActive;
    if (region) where.region = region;

    const [total, organizations] = await Promise.all([
      prisma.organizations.count({ where }),
      prisma.organizations.findMany({
        where,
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
      organizations,
    };
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * ایجاد سازمان جدید
 */
async function createOrganization(data) {
  try {
    return await prisma.organizations.create({
      data: {
        name: data.name,
        region: data.region,
        current_round: data.current_round || 1,
        is_active: data.is_active !== false, // پیش‌فرض: فعال
      },
    });

  }

  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * به‌روزرسانی سازمان
 */
async function updateOrganization(id, data) {
  try {
    return await prisma.organizations.update({
      where: { id: Number(id) },
      // با تغییر دور، پخش دور جدید هنوز شروع نشده است
      data: data.current_round !== undefined ? { ...data, distribution_started: false } : data,
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * حذف سازمان (soft delete با غیرفعال کردن)
 */
async function deactivateOrganization(id) {
  try {
    return await prisma.organizations.update({
      where: { id: Number(id) },
      data: { is_active: false },
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * افزایش دور توزیع سازمان
 */
async function incrementRound(id) {
  try {
    return await prisma.organizations.update({
      where: { id: Number(id) },
      data: {
        current_round: {
          increment: 1,
        },
        distribution_started: false,
      },
    });
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * چک کردن وجود سازمان با نام مشابه
 */
async function checkOrganizationNameExists({ name, excludeOrgId }) {
  try {
    const where = {
      name: name
    };

    if (excludeOrgId) {
      where.id = { not: Number(excludeOrgId) };
    }

    const count = await prisma.organizations.count({ where });
    return count > 0;
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

/**
 * آمار سازمان (تعداد درخواست‌ها، تحویل‌ها)
 */
async function getOrganizationStats(organizationId) {
  try {
    const orgId = Number(organizationId);
    
    // یافتن دور جاری سازمان
    const org = await prisma.organizations.findUnique({ 
      where: { id: orgId }, 
      select: { current_round: true } 
    });

    if (!org) {
      throw new AppError("سازمان یافت نشد", 404);
    }

    const currentRound = org.current_round;

    const [totalRequests, pendingRequests, deliveredRequests] = await Promise.all([
      prisma.requests.count({
        where: { 
          organization_id: orgId, 
          round: currentRound  // ✅ تصحیح شد: round نه current_round
        },
      }),
      prisma.requests.count({
        where: {
          organization_id: orgId,
          round: currentRound,  // ✅ تصحیح شد
          status: "pending",
        },
      }),
      prisma.requests.count({
        where: {
          organization_id: orgId,
          round: currentRound,  // ✅ تصحیح شد
          status: "delivered",
        },
      }),
    ]);

    return {
      total_requests: totalRequests,
      pending_requests: pendingRequests,
      delivered_requests: deliveredRequests,
      current_round: currentRound,
    };
  }
  catch (err) {
    throw new AppError(err.message, err.statusCode || 500);
  }
}

module.exports = {
  findOrganizationById,
  listOrganizations,
  createOrganization,
  updateOrganization,
  deactivateOrganization,
  incrementRound,
  checkOrganizationNameExists,
  getOrganizationStats,
};