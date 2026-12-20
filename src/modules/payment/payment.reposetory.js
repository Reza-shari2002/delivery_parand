const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");
const { request } = require("node:https");

async function getSettingValue(key) {
  try {
    const row = await prisma.settings.findUnique({
      where: { setting_key: key },
      select: { setting_value: true },
    });
    return row ? row.setting_value : null;
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function createTransaction({ requestId, userId, serviceType, authority, amount }) {
  try {
    return await prisma.transactions.create({
      data: {
        request_id: Number(requestId),
        user_id: Number(userId),
        service_type: serviceType,
        authority,
        amount: BigInt(amount),
      },
      select: { id: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findTransactionByAuthority(authority) {
  try {
    return await prisma.transactions.findUnique({
      where: { authority },
      select: { id: true, request_id: true, user_id: true, amount: true, status: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

// updateMany با شرط pending: اگر دو Callback هم‌زمان رسید، فقط یکی اثر می‌کند
async function markTransactionSuccess(id, refId) {
  try {
    return await prisma.transactions.updateMany({
      where: { id: Number(id), status: "pending" },
      data: { status: "success", ref_id: refId },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function markTransactionFailed(id) {
  try {
    return await prisma.transactions.updateMany({
      where: { id: Number(id), status: "pending" },
      data: { status: "failed" },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

// تراکنش موفقی که هنوز به هیچ درخواست مجددی وصل نشده
async function findUnusedSuccessfulTransaction({ requestId, userId, serviceType }) {
  try {
    return await prisma.transactions.findFirst({
      where: {
        request_id: Number(requestId),
        user_id: Number(userId),
        service_type: serviceType,
        status: "success",
        facility_requests: { is: null },
      },
      orderBy: { id: "desc" },
      select: { id: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


async function findSuccessfulTransaction({ requestId, userId, serviceType }) {
  try {
    return await prisma.transactions.findFirst({
      where: {
        request_id: Number(requestId),
        user_id: Number(userId),
        service_type: serviceType,
        status: "success",
      },
      orderBy: { id: "desc" },
      select: { id: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


////get tranactions





async function listTransactions({ page, limit, search }) {
  const where = {
    ...(search && {
      OR: [
      
        {request_id : {contains: search}} ,
        {user_id : {contains : search}} , 
        {authority : {contains : search}} 
    
      ],
    }),
  };

  try {
    const [rows, total] = await prisma.$transaction([
      prisma.transactions.findMany({
        where,
        orderBy: [ { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
        request_id : true , 
        user_id:true , 
        service_type: true , 
        authority : true ,
        ref_id:true , 
        amount : true , 
        status : true ,
        users : {select:{national_code:true , full_name:true , phone :true}}
        },
      }),
      prisma.transactions.count({ where }),
    ]);

    return { rows, total };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}
module.exports = {
  getSettingValue,
  createTransaction,
  findSuccessfulTransaction , 
  findTransactionByAuthority,
  markTransactionSuccess,
  markTransactionFailed,
  findUnusedSuccessfulTransaction,

  listTransactions
};