const AppError = require('../../config/AppErrore');
const prisma = require('../../config/db');



//staff


function getTodayInTehran() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const value = (type) => parts.find((part) => part.type === type).value;

  return `${value("year")}-${value("month")}-${value("day")}`;
}

async function getStaffReminders(adminId) {
  const today = getTodayInTehran();

  // calendar_days.day_date در Prisma از نوع DateTime با @db.Date است.
  const todayDate = new Date(`${today}T00:00:00.000Z`);

  // هر دو query مستقل‌اند؛ داخل آرایه await نمی‌گذاریم.
  const [pendingRequests, todayAppointments] = await prisma.$transaction([
    prisma.facility_requests.findMany({
      where: {
        assigned_admin_id: adminId,
        status: "pending_review",
      },
      select: { id: true },
      orderBy: { id: "desc" },
    }),

    prisma.appointments.findMany({
      where: {
        service_type: "org_facility",
        calendar_days: {
          is: { day_date: todayDate },
        },
      },
      select: {
        id: true,
        request_id: true,
      },
      orderBy: { id: "asc" },
    }),
  ]);

  // چون appointments به facility_requests رابطه ندارد،
  // فقط نوبت‌های درخواست‌های متعلق به همین ادمین را نگه می‌داریم.
  let staffAppointments = [];

  if (todayAppointments.length > 0) {
    const requestIds = [
      ...new Set(todayAppointments.map((item) => item.request_id)),
    ];

    const assignedRequests = await prisma.facility_requests.findMany({
      where: {
        id: { in: requestIds },
        assigned_admin_id: adminId,
      },
      select: { id: true },
    });

    const assignedIds = new Set(
      assignedRequests.map((request) => request.id)
    );

    staffAppointments = todayAppointments.filter((appointment) =>
      assignedIds.has(appointment.request_id)
    );
  }

  return {
    pending_review: {
      count: pendingRequests.length,
      request_ids: pendingRequests.map((request) => request.id),
    },
    today_appointments: {
      date: today,
      count: staffAppointments.length,
      appointment_ids: staffAppointments.map((appointment) => appointment.id),
      request_ids: staffAppointments.map((appointment) => appointment.request_id),
    },
  };
}



// دریافت درخواست جهت بررسی دسترسی و وضعیت استعلام
async function getFacilityRequestById(requestId) {
  try {
    return await prisma.facility_requests.findUnique({
      where: { id: Number(requestId) },
      select: {
        id: true,
        assigned_admin_id: true,
        inquiry_started_at: true,
        inquiry_finished_at: true,
        status: true,
      },
    });
  } catch (err) {
    throw new AppError(err.message || "خطا در دریافت اطلاعات درخواست", 500);
  }
}

// ثبت زمان شروع استعلام و تغییر وضعیت درخواست
async function startInquiry(requestId) {
  try {
    return await prisma.facility_requests.update({
      where: { id: Number(requestId) },
      data: {
        inquiry_started_at: new Date(),
        status: "in_inquiry",
      },
    });
  } catch (err) {
    throw new AppError(err.message || "خطا در ثبت زمان شروع استعلام", 500);
  }
}




async function saveInquiry({ requestId, items, results, status }) {
  const id = Number(requestId);

  try {
    await prisma.$transaction(async (tx) => {
      // ذخیره مجدد قبل از پایان استعلام مجاز است؛ ردیف‌ها و نتایج قبلی جایگزین می‌شوند
      await tx.request_results.deleteMany({ where: { request_id: id } });
      await tx.request_inquiry_items.deleteMany({ where: { request_id: id } });

      await tx.request_inquiry_items.createMany({
        data: items.map((i) => ({
          request_id: id,
          party: i.party,
          item_type: i.item_type,
          is_approved: i.is_approved,
          bank_name: i.is_approved ? null : i.bank_name,
          amount: i.is_approved ? null : BigInt(i.amount),
          quantity: i.is_approved ? null : i.quantity,
        })),
      });

      // شناسه ردیف‌ها لازم است تا هر خطا به ردیف خودش وصل شود
      const created = await tx.request_inquiry_items.findMany({
        where: { request_id: id },
        select: { id: true, party: true, item_type: true },
      });
      const itemIdByKey = new Map(created.map((c) => [`${c.party}:${c.item_type}`, c.id]));

      await tx.request_results.createMany({
        data: results.map((r) => ({
          request_id: id,
          inquiry_item_id: r.party ? itemIdByKey.get(`${r.party}:${r.item_type}`) : null,
          result_type: r.result_type,
          message: r.message,
        })),
      });

      // شرط inquiry_finished_at: null جلوی ویرایش هم‌زمان با «پایان استعلام» را می‌گیرد
      const updated = await tx.facility_requests.updateMany({
        where: { id, inquiry_finished_at: null },
        data: { status },
      });
      if (updated.count !== 1) {
        throw new AppError("استعلام این درخواست پایان یافته است", 409);
      }
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(err.message, 500);
  }
}

async function findErrorMessages(requestId) {
  try {
    const rows = await prisma.request_results.findMany({
      where: { request_id: Number(requestId), result_type: "error" },
      orderBy: { id: "asc" },
      select: { message: true },
    });
    return rows.map((r) => r.message);
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}




module.exports = { getStaffReminders  ,getFacilityRequestById , startInquiry  , saveInquiry , findErrorMessages};



