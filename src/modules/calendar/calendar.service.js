const AppError = require("../../config/AppErrore");
const repo = require("./calendar.reposetory");
const { todayTehranString, toDateOnly, dateToString, addDays , diffDays, getWeekday, } = require("../../utils/date");
const { toJalaliString } = require("../../utils/jalali");

const MAX_RANGE_DAYS = 366;


function formatDay(d) {
  const remaining = Math.max(0, d.capacity - d.booked_count);
  const isHoliday = !!d.is_holiday;

  return {
    id: d.id,
    date: dateToString(d.day_date),
    capacity: d.capacity,
    booked_count: d.booked_count,
    remaining,
    is_holiday: isHoliday,
    is_available: !isHoliday && remaining > 0,
  };
}

async function getAvailableDays({ from, to }) {


  const tomorrow = addDays(todayTehranString(), 1);
  const fromStr = from && from > tomorrow ? from : tomorrow;
  const toStr = to || addDays(fromStr, 60);

  if (toStr < fromStr) {
    throw new AppError("بازه تاریخ نامعتبر است", 400);
  }
  if (addDays(fromStr, 92) < toStr) {
    throw new AppError("بازه انتخابی نباید بیش از ۹۲ روز باشد", 400);
  }

  const days = await repo.findDaysInRange({ from: toDateOnly(fromStr), to: toDateOnly(toStr) });

  return { from: fromStr, to: toStr, days: days.map(formatDay) };
}

async function getDayById(id) {
  const day = await repo.findDayById(id);
  return day ? formatDay(day) : null;
}



////super admin upload date

function resolveRange({ from, to, defaultFrom, defaultSpanDays }) {
  const fromStr = from || defaultFrom;
  const toStr = to || addDays(fromStr, defaultSpanDays);

  if (toStr < fromStr) {
    throw new AppError("پایان بازه نمی‌تواند قبل از شروع باشد", 400);
  }
  if (diffDays(fromStr, toStr) + 1 > MAX_RANGE_DAYS) {
    throw new AppError(`بازه نباید بیش از ${MAX_RANGE_DAYS} روز باشد`, 400);
  }

  return { fromStr, toStr };
}

async function getSettingsService({ from, to }) {
  const tomorrow = addDays(todayTehranString(), 1);
  const { fromStr, toStr } = resolveRange({
    from, to, defaultFrom: tomorrow, defaultSpanDays: 92,
  });
  const [days, bounds] = await Promise.all([
    repo.findDaysInRange({ from: toDateOnly(fromStr), to: toDateOnly(toStr) }),
    repo.findConfiguredBounds(toDateOnly(tomorrow)),
  ]);

  return {
    // کل بازه‌ای که از فردا به بعد تعریف شده (مستقل از from/to)
    configured_range: bounds.first
      ? { first_date: dateToString(bounds.first), last_date: dateToString(bounds.last) }
      : null,
    from: fromStr,
    to: toStr,
    days: days.map((d) => {
      const date = dateToString(d.day_date);
      return {
        id: d.id,
        date,
        weekday: getWeekday(date),
        capacity: d.capacity,
        is_holiday: !!d.is_holiday,
      };
    }),
  };
}





async function updateSettingsService({
  from, to, default_capacity, holiday_weekdays, holidays, capacity_overrides,
}) {
  const today = todayTehranString();

  if (from <= today) {
    throw new AppError("شروع بازه باید از فردا یا بعد از آن باشد", 400);
  }
  if (to < from) {
    throw new AppError("پایان بازه نمی‌تواند قبل از شروع باشد", 400);
  }

  const totalDays = diffDays(from, to) + 1;
  if (totalDays > MAX_RANGE_DAYS) {
    throw new AppError(`بازه نباید بیش از ${MAX_RANGE_DAYS} روز باشد`, 400);
  }

  const outside = [...holidays, ...capacity_overrides.map((o) => o.date)].find(
    (d) => d < from || d > to
  );
  if (outside) {
    throw new AppError(`تاریخ ${toJalaliString(outside)} خارج از بازه انتخابی است`, 400);
  }

  const holidaySet = new Set(holidays);
  const weekdaySet = new Set(holiday_weekdays);
  const overrideMap = new Map(capacity_overrides.map((o) => [o.date, o.capacity]));

  const clash = capacity_overrides.find((o) => holidaySet.has(o.date));
  if (clash) {
    throw new AppError(`برای روز تعطیل (${toJalaliString(clash.date)}) ظرفیت مشخص نشود`, 400);
  }

  const existing = await repo.findDaysInRange({ from: toDateOnly(from), to: toDateOnly(to) });
  const existingByDate = new Map(existing.map((d) => [dateToString(d.day_date), d]));

  const toCreate = [];
  const toUpdate = [];
  const conflicts = [];
  let unchanged = 0;

  // وضعیت همه روزهای بازه از روی تنظیمات محاسبه می‌شود (idempotent)
  for (let i = 0; i < totalDays; i += 1) {
    const date = addDays(from, i);
    const is_holiday = holidaySet.has(date) || weekdaySet.has(getWeekday(date));
    const capacity = overrideMap.has(date) ? overrideMap.get(date) : default_capacity;
    const day = existingByDate.get(date);

    if (!day) {
      toCreate.push({ day_date: toDateOnly(date), capacity, is_holiday });
      continue;
    }

    if (day.capacity === capacity && !!day.is_holiday === is_holiday) {
      unchanged += 1;
      continue;
    }

    // روز دارای نوبت: تعطیل شدن یا ظرفیت کمتر از تعداد نوبت‌ها مجاز نیست
    const blocked = is_holiday ? day.booked_count > 0 : capacity < day.booked_count;
    if (blocked) {
      conflicts.push(date);
      continue;
    }

    toUpdate.push({ id: day.id, capacity, is_holiday });
  }

  if (conflicts.length > 0) {
    const shown = conflicts.slice(0, 10).map(toJalaliString).join("، ");
    const extra = conflicts.length > 10 ? ` و ${conflicts.length - 10} روز دیگر` : "";
    throw new AppError(
      `در روزهای زیر نوبت ثبت‌شده وجود دارد و ظرفیت یا تعطیلی آن‌ها قابل تغییر نیست: ${shown}${extra}`,
      409
    );
  }

  await repo.applyRangeSettings({ toCreate, toUpdate });

  return {
    from,
    to,
    days_total: totalDays,
    created: toCreate.length,
    updated: toUpdate.length,
    unchanged,
  };
}




async function getUsageService({ from, to }) {
  const today = todayTehranString();
  const { fromStr, toStr } = resolveRange({
    from, to, defaultFrom: addDays(today, -30), defaultSpanDays: 90,
  });

  const days = await repo.findDaysInRange({ from: toDateOnly(fromStr), to: toDateOnly(toStr) });

  const items = days.map((d) => {
    const date = dateToString(d.day_date);
    const isHoliday = !!d.is_holiday;
    return {
      id: d.id,
      date,
      weekday: getWeekday(date),
      capacity: d.capacity,
      booked_count: d.booked_count,
      remaining: isHoliday ? 0 : Math.max(0, d.capacity - d.booked_count),
      is_holiday: isHoliday,
    };
  });

  return {
    from: fromStr,
    to: toStr,
    totals: {
      days_count: items.length,
      total_capacity: items.filter((i) => !i.is_holiday).reduce((s, i) => s + i.capacity, 0),
      total_booked: items.reduce((s, i) => s + i.booked_count, 0),
    },
    days: items,
  };
}



module.exports.getAvailableDays = getAvailableDays ;
module.exports.getDayById = getDayById ;


////super admin calender setting

module.exports.getSettingsService = getSettingsService;
module.exports.getUsageService = getUsageService;
module.exports.updateSettingsService = updateSettingsService;