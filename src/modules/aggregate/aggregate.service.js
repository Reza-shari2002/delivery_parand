const AppError = require("../../config/AppErrore");
const repo = require("./aggregate.reposetory");

async function aggregateWarehouse() {
  const warehouse = await repo.findAggregate();
  if (!warehouse) throw new AppError("انبار تجمیعی تعریف نشده است", 404);
  return warehouse;
}

async function chargeService({ source_warehouse_id, package_id, quantity }) {
  const aggregate = await aggregateWarehouse();
  return repo.move({
    sourceId: source_warehouse_id,
    destinationId: aggregate.id,
    centralId: source_warehouse_id,
    packageId: package_id,
    quantity,
  });
}

async function returnService({ destination_warehouse_id, package_id, quantity }) {
  const aggregate = await aggregateWarehouse();
  return repo.move({
    sourceId: aggregate.id,
    destinationId: destination_warehouse_id,
    centralId: destination_warehouse_id,
    packageId: package_id,
    quantity,
  });
}

async function deliveryService(body) {
  const aggregate = await aggregateWarehouse();
  return repo.deliver(aggregate.id, body);
}

async function listDeliveriesService({ page, limit }) {
  const { total, rows } = await repo.listDeliveries({ page, limit });
  return { deliveries: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

module.exports = { listDeliveriesService, chargeService, returnService, deliveryService };
