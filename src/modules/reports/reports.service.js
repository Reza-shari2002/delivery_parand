const AppError = require("../../config/AppErrore");
const repo = require("./reports.reposetory");
const { tehranDayStart, addDays } = require("../../utils/date");

async function listRequestsService({ delivered_from, delivered_to, ...filters }) {
  if (delivered_from && delivered_to && delivered_to < delivered_from) {
    throw new AppError("بازه تاریخ نامعتبر است", 400);
  }

  const { total, rows } = await repo.listRequests({
    ...filters,
    deliveredFrom: delivered_from ? tehranDayStart(delivered_from) : undefined,
    deliveredBefore: delivered_to ? tehranDayStart(addDays(delivered_to, 1)) : undefined,
  });

  const { page, limit } = filters;
  return { requests: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

module.exports = { listRequestsService };
