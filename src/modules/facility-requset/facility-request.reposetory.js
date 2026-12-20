const { number, preferences } = require('joi');
const AppError = require('../../config/AppErrore');
const prisma = require('../../config/db');



async function findLatestFacilityRequest(userId, organizationId, roundNo) {
  try {
    return await prisma.facility_requests.findFirst({
      where: {
        user_id: Number(userId),
        organization_id: Number(organizationId),
        round_no: Number(roundNo),
      },
      orderBy: { attempt_no: "desc" },
      select: {
        id: true,
        status: true,
        attempt_no: true,
        inquiry_finished_at: true,
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


async function findRequestByUserAndOrg({ userId, organizationId, roundNo }) {
  try {
    return await prisma.facility_requests.findFirst({
      where: {
        user_id: Number(userId),
        organization_id: Number(organizationId),
        round_no: Number(roundNo)
      },
      select: { id: true, status: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


function controll_assign(id) {
  return id % 2 === 0 ? 2 : 1;
}

async function createRequestWithDocuments({
  userId,
  organizationId,
  memberId,
  postal_code,
  postal_code_g1,
  postal_code_g2,
  documents,
  roundNo,
}) {
  try {
    return await prisma.$transaction(async (tx) => {
      // ابتدا درخواست ساخته می‌شود و id واقعی را می‌گیریم
      const request = await tx.facility_requests.create({
        data: {
          round_no: Number(roundNo),
          user_id: Number(userId),
          organization_id: Number(organizationId),
          member_id: Number(memberId),
          postal_code,
          postal_code_g1,
          postal_code_g2,
          terms_accepted_at: new Date(),
          request_documents: {
            create: documents.map((d) => ({
              doc_type: d.doc_type,
              file_path: d.file_path,
              mime_type: d.mime_type,
              file_size: d.file_size,
            })),
          },
        },
        select: {
          id: true,
          attempt_no: true,
          status: true,
          created_at: true,
        },
      });

      // تخصیص کارمند بر اساس زوج یا فرد بودن id
      const assignedAdminId = controll_assign(request.id);

      // به‌روزرسانی درخواست با assigned_admin_id مناسب
      return await tx.facility_requests.update({
        where: { id: request.id },
        data: { assigned_admin_id: assignedAdminId },
        select: {
          id: true,
          attempt_no: true,
          status: true,
          created_at: true,
          assigned_admin_id: true,
        },
      });
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw new AppError(
        "شما یک بار مجاز به ثبت درخواست هستید و درخواست شما قبلاً ثبت شده است",
        409
      );
    }

    throw new AppError(err.message, 500);
  }
}

async function seenTaskbyuser(reqId) {
  const now = new Date();
  try {
    await prisma.facility_requests.updateMany({ where: { user_viewed_at: null, id: reqId }, data: { user_viewed_at: now } });
    return;
  }
  catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findLatestRequestByuser({ userId }) {
  try {

    const data = await prisma.facility_requests.findFirst({
      where: { user_id: userId },
      orderBy: [{ round_no: "desc" }, { attempt_no: "desc" }],
      select: {
        round_no: true,
        id: true,
        attempt_no: true,
        status: true,
        inquiry_started_at: true,
        inquiry_finished_at: true,
        first_viewed_at: true,
        organizations: {
          select: {
            id: true, name: true, current_round: true
          }
        },
        request_results: {
          select: { result_type: true, message: true },
          orderBy: { id: "asc" },
        }
      }
    })
    return data;
  } catch (err) {
    throw new AppError(err.message, 500);
  }

}

async function findRequestByIdForUser({ requestId, userId }) {
  try {
    return await prisma.facility_requests.findFirst({
      where: { id: Number(requestId), user_id: Number(userId) },
      select: {
        id: true,
        user_id: true,
        organization_id: true,
        member_id: true,
        round_no: true,
        attempt_no: true,
        status: true,
        inquiry_finished_at: true,
        organizations: { select: { is_active: true, current_round: true } },
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

async function findLatestRequestInRound({ userId, organizationId, roundNo }) {
  try {
    return await prisma.facility_requests.findFirst({
      where: {
        user_id: Number(userId),
        organization_id: Number(organizationId),
        round_no: Number(roundNo),
      },
      orderBy: { attempt_no: "desc" },
      select: { id: true },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}


async function createResubmission({ original, transactionId, postal_code,
  postal_code_g1,
  postal_code_g2, documents }) {
  try {
    return await prisma.$transaction(async (tx) => {

      const request = await tx.facility_requests.create({
        data: {
          user_id: original.user_id,
          organization_id: original.organization_id,
          member_id: original.member_id,
          round_no: original.round_no,
          attempt_no: original.attempt_no + 1,
          transaction_id: transactionId,
          postal_code,
          postal_code_g1,
          postal_code_g2,
          terms_accepted_at: new Date(),
          request_documents: {
            create: documents.map((d) => ({
              doc_type: d.doc_type,
              file_path: d.file_path,
              mime_type: d.mime_type,
              file_size: d.file_size,
            })),
          },
        },
        select: { id: true, attempt_no: true, status: true, created_at: true },
      });


      const assignedAdminId = controll_assign(request.id);

      return await tx.facility_requests.update({
        where: { id: request.id },
        data: { assigned_admin_id: assignedAdminId },
        select: {
          id: true,
          attempt_no: true,
          status: true,
          created_at: true,
          assigned_admin_id: true,
        },
      });




    })
  } catch (err) {
    if (err.code === "P2002") {
      throw new AppError("این درخواست قبلاً ثبت مجدد شده یا پرداخت آن استفاده شده است", 409);
    }
    throw new AppError(err.message, 500);
  }
}



/////staff admin


// فرض: prisma و AppError مثل سایر توابع ریپازیتوری import شده‌اند.

async function getAdminFacilityRequests({ adminId, page, limit, status, nationalCode }) {
  const where = {
    assigned_admin_id: Number(adminId),
    ...(status && { status }),
    ...(nationalCode && { organization_members: { national_code: nationalCode } }),
  };

  try {
    const requests = await prisma.facility_requests.findMany({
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
      },
    });

    const total = await prisma.facility_requests.count({ where });

    // فقط درخواست‌های همین صفحه که هنوز بازدید نشده‌اند
    const unseenIds = requests.filter((r) => !r.first_viewed_at).map((r) => r.id);

    if (unseenIds.length > 0) {
      const now = new Date();

      await prisma.facility_requests.updateMany({
        // شرط null جلوی بازنویسی زمانِ اولین بازدید را می‌گیرد
        where: { id: { in: unseenIds }, first_viewed_at: null },
        data: { first_viewed_at: now },
      });

      requests.forEach((r) => {
        if (!r.first_viewed_at) r.first_viewed_at = now;
      });
    }

    return {
      requests,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      newly_viewed_count: unseenIds.length,
    };
  } catch (err) {
    logger.error("getAdminFacilityRequests", { message: err.message });
    throw new AppError("server error", 500);
  }
}


async function getRequestDetail(reqId) {
  try {
    const data = await prisma.facility_requests.findFirst({
      where: {
        id: Number(reqId),
      },
      select: {
        id: true,
        status: true,
        round_no: true,
        attempt_no: true,
        created_at: true,
        postal_code: true,
        postal_code_g1: true,
        postal_code_g2: true,
        organizations: {
          select: {
            name: true,
            current_round: true,
          },
        },
        organization_members: {
          select: {
            national_code: true,
            first_name: true,
            last_name: true,
            phone: true,
          },
          request_results: {
            orderBy: { id: "asc" },
            select: { result_type: true, message: true, created_at: true },
          },

        },
      },
    });

    if (!data) {
      throw new AppError("درخواست مورد نظر یافت نشد", 404);
    }

    return data;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(err.message, 500);
  }
}


async function printRequestRepo(reqId) {
  try {
    const now = new Date();
    const request = await prisma.facility_requests.findFirst({ where: { id: Number(reqId) }, select: { id: true, printed_at: true } });


    if (!request) {
      throw new AppError("درخواست مورد نظر وجود ندارد", 404)
    }
    if (request.printed_at !== null) {
      throw new AppError("این درخواست یک بار پرینت شده است.", 404);
    }
    await prisma.facility_requests.update({ where: { id: Number(reqId) }, data: { printed_at: now } });
    return
  }
  catch (err) {
    if (err instanceof AppError) { throw err };
    new AppError(err.message, 500);
  }
}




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


async function findRequestForStaff({ requestId, adminId }) {
  try {
    return await prisma.facility_requests.findFirst({
      where: { id: Number(requestId), assigned_admin_id: Number(adminId) },
      select: {
        id: true,
        status: true,
        attempt_no: true,
        inquiry_started_at: true,
        inquiry_finished_at: true,
        users: { select: { phone: true } },
        organizations: { select: { current_round: true } },
        round_no: true
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}



async function markInquiryFinished({ requestId, adminId, finishedAt }) {
  try {
    const result = await prisma.facility_requests.updateMany({
      where: {
        id: Number(requestId),
        assigned_admin_id: Number(adminId),
        inquiry_finished_at: null,
        status: { in: ["approved", "rejected"] },
      },
      data: { inquiry_finished_at: finishedAt },
    });
    return result.count;
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}




//////super admin   check 


async function findAdminRequestTimings({ adminId, createdFrom, createdBefore }) {
  try {
    return await prisma.facility_requests.findMany({
      where: {
        assigned_admin_id: Number(adminId),
        ...((createdFrom || createdBefore) && {
          created_at: {
            ...(createdFrom && { gte: createdFrom }),
            ...(createdBefore && { lt: createdBefore }),
          },
        }),
      },
      select: {
        id: true,
        status: true,
        created_at: true,
        first_viewed_at: true,
        inquiry_started_at: true,
        inquiry_finished_at: true,
      },
    });
  } catch (err) {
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
        postal_code: true,
        postal_code_g1: true,
        postal_code_g2: true,
        terms_accepted_at: true,
        created_at: true,
        first_viewed_at: true,
        user_viewed_at:true,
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

module.exports.findLatestFacilityRequest = findLatestFacilityRequest;
module.exports.createRequestWithDocuments = createRequestWithDocuments;
module.exports.findRequestByUserAndOrg = findRequestByUserAndOrg;
module.exports.findLatestRequestByuser = findLatestRequestByuser;
module.exports.findRequestByIdForUser = findRequestByIdForUser;
module.exports.findLatestRequestInRound = findLatestRequestInRound;
module.exports.createResubmission = createResubmission;
module.exports.seenTaskbyuser = seenTaskbyuser;


/////staff


module.exports.getAdminFacilityRequests = getAdminFacilityRequests;
module.exports.getRequestDetail = getRequestDetail;
module.exports.printRequestRepo = printRequestRepo;
module.exports.getFacilityRequestById = getFacilityRequestById;
module.exports.startInquiry = startInquiry;
module.exports.findRequestForStaff = findRequestForStaff;
module.exports.markInquiryFinished = markInquiryFinished;
module.exports.findRequestDetail = findRequestDetail;


//////super admin   check 


module.exports.findAdminRequestTimings = findAdminRequestTimings;