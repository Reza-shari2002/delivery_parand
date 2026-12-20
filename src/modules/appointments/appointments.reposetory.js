const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { todayTehranString } = require("../../utils/date");


const calendarRepo = require("../calendar/calendar.reposetory");
const SERVICE_TYPE = "org_facility";

async function findAppointmentByRequestId(requestId) {
  try {
    return await prisma.appointments.findFirst({
      where: {
        service_type: "org_facility",
        request_id: Number(requestId),
      },
      select: {
        appointment_time: true,
        calendar_days: { select: { day_date: true } },
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

//reesereve repo


async function saveAppointmentWithReservation({ requestId, dayId, time, adminId }) {
  const today = todayTehranString();
  const timeValue = new Date(`1970-01-01T${time}:00.000Z`);

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.appointments.findFirst({
        where: { service_type: SERVICE_TYPE, request_id: Number(requestId) },
        select: { id: true, calendar_day_id: true },
      });

      // همان روز: فقط ساعت عوض می‌شود و ظرفیت تغییر نمی‌کند
      if (existing && existing.calendar_day_id === Number(dayId)) {
        await tx.appointments.update({
          where: { id: existing.id },
          data: { appointment_time: timeValue, set_by_admin_id: Number(adminId) },
        });
        return { ok: true };
      }

      const reserved = await calendarRepo.reserveDay(tx, dayId, today);
      if (!reserved) {
        return { ok: false };
      }

      if (existing) {
        await tx.appointments.update({
          where: { id: existing.id },
          data: {
            calendar_day_id: Number(dayId),
            appointment_time: timeValue,
            set_by_admin_id: Number(adminId),
          },
        });
        await calendarRepo.releaseDay(tx, existing.calendar_day_id);
      } else {
        await tx.appointments.create({
          data: {
            service_type: SERVICE_TYPE,
            request_id: Number(requestId),
            calendar_day_id: Number(dayId),
            appointment_time: timeValue,
            set_by_admin_id: Number(adminId),
          },
        });
      }

      return { ok: true };
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw new AppError("برای این درخواست قبلاً نوبت ثبت شده است", 409);
    }
    throw new AppError(err.message, 500);
  }
}

module.exports = { findAppointmentByRequestId , saveAppointmentWithReservation };