const repo = require("./appointments.reposetory");
const calendarService = require("../calendar/calendar.service");
const AppError = require("../../config/AppErrore");
const { todayTehranString } = require("../../utils/date");
  const facilityService = require("../facility-requset/facility-requset.service");



async function getAppointmentForRequest(requestId) {
  const row = await repo.findAppointmentByRequestId(requestId);
  if (!row) return null;

  return {
    // میلادی برمی‌گردد؛ تبدیل به شمسی در فرانت انجام می‌شود (طبق HLD)
    date: row.calendar_days.day_date.toISOString().slice(0, 10),
    time: row.appointment_time.toISOString().slice(11, 16),
  };
}



async function getAvailableDaysService({ from, to }) {
  return calendarService.getAvailableDays({ from, to });
}


//reserve a day

async function assignAppointmentService({ adminId, requestId, calendarDayId, time }) {
  // ایمپورت داخل تابع است چون facility-requset.service خودش این فایل را require می‌کند (وابستگی دایره‌ای)
  const facilityService = require("../facility-requset/facility-requset.service");

  const request = await facilityService.getRequestForStaff({ requestId, adminId });

  if(request.round_no !== request.organizations.current_round){
    throw new AppError("زمان اختصاص تایم برای این درخواست به پایان رسیده است"  , 409)
  }

  if (request.inquiry_finished_at) {
    throw new AppError("استعلام این درخواست پایان یافته است", 409);
  }
  if (request.status !== "approved") {
    throw new AppError("تعیین تاریخ مراجعه فقط برای درخواست تاییدشده ممکن است", 409);
  }

  const day = await calendarService.getDayById(calendarDayId);
  if (!day) {
    throw new AppError("روز انتخاب‌شده یافت نشد", 404);
  }
  if (day.is_holiday) {
    throw new AppError("روز انتخاب‌شده تعطیل است", 409);
  }
  if (day.date <= todayTehranString()) {
    throw new AppError("فقط روزهای آینده قابل انتخاب است", 409);
  }

  const result = await repo.saveAppointmentWithReservation({
    requestId: request.id,
    dayId: day.id,
    time,
    adminId,
  });

  // پیش‌بررسی بالا فقط برای پیام بهتر است؛ تصمیم نهایی ظرفیت را همین عملیات اتمی می‌گیرد
  if (!result.ok) {
    throw new AppError("ظرفیت این روز تکمیل شده است", 409);
  }

  return { request_id: request.id, appointment: { date: day.date, time } };
}

module.exports = { getAppointmentForRequest  , getAvailableDaysService , assignAppointmentService};