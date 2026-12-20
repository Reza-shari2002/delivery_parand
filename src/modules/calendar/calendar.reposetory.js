const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");

async function findDayById(id) {
  try {
    return await prisma.calendar_days.findUnique({
      where: { id: Number(id) },
      select: { id: true, day_date: true, capacity: true, booked_count: true, is_holiday: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findDaysInRange({ from, to }) {
  try {
    return await prisma.calendar_days.findMany({
      where: { day_date: { gte: from, lte: to } },
      orderBy: { day_date: "asc" },
      select: { id: true, day_date: true, capacity: true, booked_count: true, is_holiday: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


async function reserveDay(tx, dayId, todayStr) {
  const affected = await tx.$executeRaw`
    UPDATE calendar_days
    SET booked_count = booked_count + 1
    WHERE id = ${Number(dayId)}
      AND COALESCE(is_holiday, 0) = 0
      AND booked_count < capacity
      AND day_date > ${todayStr}`;
  return affected === 1;
}

async function releaseDay(tx, dayId) {
  await tx.$executeRaw`
    UPDATE calendar_days
    SET booked_count = booked_count - 1
    WHERE id = ${Number(dayId)} AND booked_count > 0`;
}






/////superAdmin 

async function findConfiguredBounds(fromDate) {
  try {
    const agg = await prisma.calendar_days.aggregate({
      where: { day_date: { gte: fromDate } },
      _min: { day_date: true },
      _max: { day_date: true },
    });
    return { first: agg._min.day_date, last: agg._max.day_date };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function applyRangeSettings({ toCreate, toUpdate }) {
  try {
    await prisma.$transaction(
      async (tx) => {
        if (toCreate.length > 0) {
          await tx.calendar_days.createMany({ data: toCreate });
        }

        for (const u of toUpdate) {
          // شرط روی booked_count جلوی تغییر هم‌زمان با ثبت نوبت را می‌گیرد
          const where = u.is_holiday
            ? { id: u.id, booked_count: 0 }
            : { id: u.id, booked_count: { lte: u.capacity } };

          const result = await tx.calendar_days.updateMany({
            where,
            data: { capacity: u.capacity, is_holiday: u.is_holiday },
          });

          if (result.count !== 1) {
            throw new AppError("همزمان با ذخیره تنظیمات، نوبتی ثبت شد؛ دوباره تلاش کنید", 409);
          }
        }
      },
      { timeout: 30000, maxWait: 5000 }
    );
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err.code === "P2002") {
      throw new AppError("تداخل در ذخیره روزها؛ دوباره تلاش کنید", 409);
    }
    throw new AppError(err.message, 500);
  }
}

module.exports = { findDayById, findDaysInRange, reserveDay, releaseDay  , findConfiguredBounds , applyRangeSettings};