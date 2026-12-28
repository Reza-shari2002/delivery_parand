const prisma = require("../../config/db");
const { toAppError } = require("../../utils/transaction");

async function listRequests({
  page, limit, organization_id, round, is_manager, service_location,
  warehouse_id, deliveredFrom, deliveredBefore, national_code, delivered,
}) {
  const delivery = {
    ...(warehouse_id && { warehouse_id }),
    ...((deliveredFrom || deliveredBefore) && {
      delivered_at: {
        ...(deliveredFrom && { gte: deliveredFrom }),
        ...(deliveredBefore && { lt: deliveredBefore }),
      },
    }),
  };

  const where = {
    ...(organization_id && { organization_id }),
    ...(round && { round }),
    ...(national_code && { national_code: { contains: national_code } }),
    ...(delivered !== undefined && { status: delivered ? "delivered" : "pending" }),
    ...(is_manager !== undefined && { is_manager }),
    ...(service_location && { service_location: { contains: service_location } }),
    ...(Object.keys(delivery).length && { deliveries: { is: delivery } }),
  };

  try {
    const [total, rows] = await Promise.all([
      prisma.requests.count({ where }),
      prisma.requests.findMany({
        where,
        include: {
          organizations: { select: { id: true, name: true } },
          deliveries: {
            include: {
              warehouses: { select: { id: true, name: true } },
              packages: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { id: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { total, rows };
  } catch (err) {
    throw toAppError(err);
  }
}

module.exports = { listRequests };
