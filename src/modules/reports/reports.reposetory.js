const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");

async function listRequests({
  page, limit, organizationId, nationalCode, status,
  assignedAdminId, inquiryFinished, createdFrom, createdBefore,
}) {
  const where = {
    ...(organizationId && { organization_id: organizationId }),
    ...(status && { status }),
    ...(assignedAdminId && { assigned_admin_id: assignedAdminId }),
    ...(nationalCode && { organization_members: { national_code: nationalCode } }),
    ...(inquiryFinished !== undefined && {
      inquiry_finished_at: inquiryFinished ? { not: null } : null,
    }),
    ...((createdFrom || createdBefore) && {
      created_at: {
        ...(createdFrom && { gte: createdFrom }),
        ...(createdBefore && { lt: createdBefore }),
      },
    }),
  };

  try {
    // به جای $transaction از Promise.all استفاده می‌کنیم
    // این کار باعث می‌شود کوئری‌ها موازی اجرا شوند و نیاز به قفل کردن دیتابیس نباشد
    const [rows, total] = await Promise.all([
      prisma.facility_requests.findMany({
        where,
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          attempt_no: true,
          round_no: true,
          status: true,
          created_at: true,
          first_viewed_at: true,
          printed_at: true,
          inquiry_started_at: true,
          inquiry_finished_at: true,
          organizations: { select: { id: true, name: true } },
          organization_members: {
            select: { first_name: true, last_name: true, national_code: true },
          },
          admins: { select: { id: true, full_name: true } },
        },
      }),
      prisma.facility_requests.count({ where }),
    ]);

    return { rows, total };
  } catch (err) {
    // لاگ کردن خطا برای دیباگ بهتر در سرور
    console.error("Error in listRequests:", err);
    throw new AppError(err.message, 500);
  }
}




async function findRequestDetail(requestId) {
  const id = Number(requestId);

  try {
    const request = await prisma.facility_requests.findUnique({
      where: { id },
      select: {
        id: true,
        user_id: true,
        organization_id: true,
        round_no: true,
        attempt_no: true,
        status: true,
        postal_code:true  , 
        postal_code_g1 : true , 
        postal_code_g2 : true , 
        terms_accepted_at: true,
        created_at: true,
        first_viewed_at: true,
        user_viewed_at: true , 
        printed_at: true,
        inquiry_started_at: true,
        inquiry_finished_at: true,
        users: { select: { phone: true } },
        organizations: { select: { id: true, name: true, current_round: true } },
        organization_members: {
          select: { first_name: true, last_name: true, national_code: true, phone: true },
        },
        admins: { select: { id: true, full_name: true, username: true } },
        transactions: {
          select: { id: true, amount: true, status: true, ref_id: true, created_at: true },
        },
        request_documents: {
          orderBy: { id: "asc" },
          select: { id: true, doc_type: true, mime_type: true, file_size: true },
        },
        request_inquiry_items: {
          orderBy: { id: "asc" },
          select: {
            party: true, item_type: true, is_approved: true,
            bank_name: true, amount: true, quantity: true,
          },
        },
        request_results: {
          orderBy: { id: "asc" },
          select: { result_type: true, message: true, created_at: true },
        },
      },
    });

    if (!request) return null;

    // appointments و sms_logs در پریسما رابطه مستقیم با درخواست ندارند
    const [appointment, smsLogs, history] = await Promise.all([
      prisma.appointments.findFirst({
        where: { service_type: "org_facility", request_id: id },
        select: {
          appointment_time: true,
          created_at: true,
          calendar_days: { select: { day_date: true } },
          admins: { select: { id: true, full_name: true } },
        },
      }),
      prisma.sms_logs.findMany({
        where: { request_id: id, purpose: "result" },
        orderBy: { id: "asc" },
        select: { status: true, message: true, created_at: true },
      }),
      prisma.facility_requests.findMany({
        where: {
          user_id: request.user_id,
          organization_id: request.organization_id,
          id: { not: id },
        },
        orderBy: [{ round_no: "desc" }, { attempt_no: "desc" }],
        select: { id: true, round_no: true, attempt_no: true, status: true, created_at: true },
      }),
    ]);

    return { request, appointment, smsLogs, history };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

module.exports = { listRequests, findRequestDetail };


