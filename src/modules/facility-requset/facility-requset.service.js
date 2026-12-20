const AppError = require("../../config/AppErrore");
const logger = require("../../config/logger");
const organizationsRepo = require('../organizations/organizations.reposetory');
const facilityRepo = require('../facility-requset/facility-request.reposetory');
const filesService = require("../files/files.service");
const orgMembersService = require("../org-members/org-members.service");
const appointmentsService = require("../appointments/appointments.service");
const paymentsService = require("../payment/payment.service");
const { MAX_ATTEMPTS } = require("../../config/constants");
const usersService = require("../user/user.service");

const prisma = require("../../config/db");


async function getOrganizationServicesStatus(userId, organizationId) {
    
  const organization = await organizationsRepo.findOrganizationById(organizationId);
  if (!organization) {
    throw new AppError("سازمان مورد نظر یافت نشد یا غیرفعال است", 404);
  }

const latestRequest = await facilityRepo.findLatestFacilityRequest(
  userId,
  organizationId,
  organization.current_round
);

  let canApply = false;
  let canViewResult = false;

  if (!latestRequest) {
    canApply = true;
    canViewResult = false;
  } else if (!latestRequest.inquiry_finished_at) {
    canApply = false;
    canViewResult = false;
  } else {
    canApply = false;
    canViewResult = true;
  }

  return {
    organization: {
      id: organization.id,
      name: organization.name,
    },
    buttons: {
      apply_facility: {
        title: "درخواست تسهیلات",
        enabled: canApply,
      },
      facility_result: {
        title: "نتیجه تسهیلات",
        enabled: canViewResult,
      },
    },
    latest_request: latestRequest
      ? {
          id: latestRequest.id,
          status: latestRequest.status,
          inquiry_finished_at: latestRequest.inquiry_finished_at,
        }
      : null,
  };
}







async function createRequestService({ user, body, files }) {


  const eligibility = await orgMembersService.checkEligibilityService({
    user,
    organizationId: body.organization_id,
    national_code: body.national_code,
  });

  const existing = await facilityRepo.findRequestByUserAndOrg({
    userId: user.id,
    organizationId: body.organization_id,
    roundNo: eligibility.round_no
  });

  if (existing) {
    if (existing.status === "rejected") {
      throw new AppError(
        "درخواست قبلی شما رد شده است؛ برای ثبت مجدد از گزینه «درخواست مجدد» استفاده کنید",
        409
      );
    }
    throw new AppError(
      "شما یک بار مجاز به ثبت درخواست هستید و درخواست شما قبلاً ثبت شده است",
      409
    );
  }
  const saved = await filesService.saveRequestImages({
    files,
    kinds: { nid_front: "national_card_front", nid_back: "national_card_back" ,  nid_front_g1: "national_card_front_g1", nid_back_g1: "national_card_back_g1" ,  nid_front_g2: "national_card_front_g2", nid_back_g2: "national_card_back_g2" , birth_cert:"birth_cert" , birth_cert_g1:"birth_cert_g1" , birth_cert_g2:"birth_cert_g2" },
  });

  try {
    const request = await facilityRepo.createRequestWithDocuments({
      userId: user.id,
      organizationId: body.organization_id,
      memberId: eligibility.member_id,
      postal_code: body.postal_code,
      postal_code_g1:body.postal_code_g1,
      postal_code_g2:body.postal_code_g2 , 
      documents: saved,
      roundNo: eligibility.round_no

    });

    logger.info("facility request created", {
      requestId: request.id,
      userId: user.id,
    });

    return request;
  } catch (err) {
    await filesService.removeFiles(saved.map((f) => f.file_path));
    throw err;
  }
}





async function getCurrentRequestService({ user }) {
  const request = await facilityRepo.findLatestRequestByuser({userId:user.id})


  // کاربر هنوز درخواستی ثبت نکرده
  if (!request) {
    return null;
  }
  // درخواست مال دوره قبل است؛ کاربر در دوره جدید دوباره می‌تواند درخواست بدهد
if (request.round_no < request.organizations.current_round) {
  return null;
}

  const base = {
    id: request.id,
    attempt_no: request.attempt_no,
    organization: { id: request.organizations.id, name: request.organizations.name },
      max_attempts: MAX_ATTEMPTS,

    submitted_at: request.created_at,
  };
  // تا پایان استعلام، نتیجه نباید به کاربر نشان داده شود
  if (!request.inquiry_finished_at) {
    return {
      ...base,
      state: "pending",
      can_resubmit: false,
      message: "درخواست شما ثبت شده است؛ منتظر اعلام نتیجه باشید.",
    };
  }
  //ثبت زمان مشاهده
  await facilityRepo.seenTaskbyuser(request.id);  

  if (request.status === "approved") {


    const appointment = await appointmentsService.getAppointmentForRequest(request.id);
    const successRecord = request.request_results.find((r) => r.result_type === "success");
    const canResubmit = request.attempt_no < MAX_ATTEMPTS;

return {
  ...base,
  state: "approved",
  can_resubmit: canResubmit,
  message:
    successRecord?.message ||
    "استعلام و مدارک شما صحیح بوده است؛ برای مراجعه در تاریخ و ساعت زیر در بانک حضور داشته باشید.",
  appointment,
};
  }

  if (request.status === "rejected") {
    console.log("this is true")
    const errors = request.request_results
      .filter((r) => r.result_type === "error")
      .map((r) => r.message);

const canResubmit = request.attempt_no < MAX_ATTEMPTS;

  return {
    ...base,
    state: "rejected",
    can_resubmit: canResubmit,
    attempts_left: MAX_ATTEMPTS - request.attempt_no,
    errors,
    ...(canResubmit
      ? {}
      : { message: "شما حد مجاز تعداد درخواست‌ها را استفاده کرده‌اید." }),
  };
  }

  // حالت پیش‌بینی‌نشده (مثلاً پایان استعلام بدون نتیجه): امن‌ترین رفتار نمایش «در انتظار» است
  return {
    ...base,
    state: "pending",
    can_resubmit: false,
    message: "درخواست شما ثبت شده است؛ منتظر اعلام نتیجه باشید.",
  };
}
//////payment




async function getResubmittableRequest({ userId, requestId }) {

  const request = await facilityRepo.findRequestByIdForUser({requestId, userId });
  if (!request) {
    throw new AppError("درخواست یافت نشد", 404);
  }

  if (!request.organizations.is_active) {
    throw new AppError("سازمان مورد نظر غیرفعال است", 403);
  }

  if (request.round_no !== request.organizations.current_round) {
    throw new AppError("دوره این درخواست به پایان رسیده است", 409);
  }

  // فقط آخرین درخواست دوره قابل ثبت مجدد است (جلوی استفاده از درخواست‌های قدیمی‌تر را می‌گیرد)
  const latest = await facilityRepo.findLatestRequestInRound({
    userId,
    organizationId: request.organization_id,
    roundNo: request.round_no,
  });

  if (latest.id !== request.id) {
    throw new AppError("درخواست جدیدتری برای شما ثبت شده است", 409);
  }



  if (request.status !== "rejected" ) {
    throw new AppError("درخواست در حال بررسی می‌باشد؛ صبور باشید", 409);
  }

  if (request.attempt_no >= MAX_ATTEMPTS) {
    throw new AppError("شما حد مجاز تعداد درخواست‌ها را استفاده کرده‌اید", 409);
  }

  return request;
}



async function startResubmitPaymentService({ user, requestId }) {
  const request = await getResubmittableRequest({ userId: user.id, requestId });

  // قبلاً پرداخت کرده ولی مدارک را نفرستاده؛ پرداخت دوباره نمی‌خواهد
  const paid = await paymentsService.findUnusedSuccessfulTransaction({
    requestId: request.id,
    userId: user.id,
  });
  if (paid) {
    return { already_paid: true, payment_url: null };
  }

  const payment = await paymentsService.createPaymentService({
    userId: user.id,
    phone: user.phone,
    requestId: request.id,
    description: `هزینه درخواست مجدد تسهیلات - درخواست ${request.id}`,
  });

  return { already_paid: false, payment_url: payment.payment_url };
}



async function resubmitRequestService({ user, requestId, body, files }) {
  const original = await getResubmittableRequest({ userId: user.id, requestId });

  const transaction = await paymentsService.findUnusedSuccessfulTransaction({
    requestId: original.id,
    userId: user.id,
  });

  if (!transaction) {
    throw new AppError("ابتدا هزینه درخواست مجدد را پرداخت کنید", 402);
  }

  const saved = await filesService.saveRequestImages({
    files,
    kinds: { nid_front: "national_card_front", nid_back: "national_card_back" ,  nid_front_g1: "national_card_front_g1", nid_back_g1: "national_card_back_g1" ,  nid_front_g2: "national_card_front_g2", nid_back_g2: "national_card_back_g2" , birth_cert:"birth_cert" , birth_cert_g1:"birth_cert_g1" , birth_cert_g2:"birth_cert_g2" },
  });

  try {
    const created = await facilityRepo.createResubmission({
      original,
      transactionId: transaction.id,
      postal_code: body.postal_code,
      postal_code_g1:body.postal_code_g1,
      postal_code_g2:body.postal_code_g2 , 
      documents: saved,
    });

    logger.info("facility request resubmitted", {
      requestId: created.id,
      originalId: original.id,
      userId: user.id,
    });

    return created;
  } catch (err) {
    await filesService.removeFiles(saved.map((f) => f.file_path));
    throw err;
  }
}
///////staff services


async function getAllrequsets({ adminId, page, limit, status, national_code }) {
  return facilityRepo.getAdminFacilityRequests({
    adminId,
    page,
    limit,
    status,
    nationalCode: national_code,
  });
}




const toNumber = (v) => (v === null || v === undefined ? null : Number(v)); // BigInt در JSON نمی‌نشیند
const {tehranDayStart , addDays , dateToString}  = require("../../utils/date");

async function getRequestDetailService({ requestId }) {
  const data = await facilityRepo.findRequestDetail(requestId);
  if (!data) {
    throw new AppError("درخواست یافت نشد", 404);
  }
  
  const { request: r, appointment, smsLogs, history } = data;

  return {
    id: r.id,
    status: r.status,
    round_no: r.round_no,
    attempt_no: r.attempt_no,
    postal_code:r.postal_code  , 
    postal_code_g1 :r.postal_code_g1 , 
    postal_code_g2 : r.postal_code_g2 , 
    user: { id: r.user_id, phone: r.users.phone },
    organization: r.organizations,
    member: r.organization_members,
    assigned_admin: r.admins,

    // همه زمان‌های ثبت‌شده برای این درخواست
    timeline: {
      submitted_at: r.created_at,
      terms_accepted_at: r.terms_accepted_at,
      first_viewed_at: r.first_viewed_at,
      printed_at: r.printed_at,
      user_viewed_at : r.user_viewed_at ,
      inquiry_started_at: r.inquiry_started_at,
      inquiry_finished_at: r.inquiry_finished_at,
      appointment_set_at: appointment ? appointment.created_at : null,
    },

    documents: r.request_documents.map((d) => ({
      id: d.id,
      doc_type: d.doc_type,
      mime_type: d.mime_type,
      file_size: d.file_size,
      url: `/files/${d.id}`,
    })),

    transaction: r.transactions
      ? {
          id: r.transactions.id,
          amount: toNumber(r.transactions.amount),
          status: r.transactions.status,
          ref_id: r.transactions.ref_id,
          created_at: r.transactions.created_at,
        }
      : null,

    inquiry: {
      items: r.request_inquiry_items.map((i) => ({
        party: i.party,
        item_type: i.item_type,
        is_approved: i.is_approved,
        bank_name: i.bank_name,
        amount: toNumber(i.amount),
        quantity: i.quantity,
      })),
      results: r.request_results.map((x) => ({
        result_type: x.result_type,
        message: x.message,
        created_at: x.created_at,
      })),
    },

    appointment: appointment
      ? {
          date: dateToString(appointment.calendar_days.day_date),
          time: appointment.appointment_time.toISOString().slice(11, 16),
          set_by: appointment.admins,
          created_at: appointment.created_at,
        }
      : null,

    sms: smsLogs,
    history,
  };
}

async function getRequestForStaff({ requestId, adminId }) {
  const request = await facilityRepo.findRequestForStaff({ requestId, adminId });
  if (!request) {
    throw new AppError("درخواست یافت نشد", 404);
  }
  return request;
}

async function printRequest(reqId , adminId) {
  try{
    const  request = await getRequestForStaff({requestId:reqId , adminId});
    await facilityRepo.printRequestRepo(reqId);
    return ;
  }
  catch(err){
 throw err;
  }
}





async function markInquiryFinished({ requestId, adminId }) {
  const finishedAt = new Date();
  const count = await facilityRepo.markInquiryFinished({ requestId, adminId, finishedAt });
  return count === 1 ? finishedAt : null;
}


async function createRequestByStaffService({ admin, body, files }) {
  const { phone, ...requestBody } = body;

  // اول عضویت چک می‌شود تا با شماره اشتباه، کاربر بی‌خودی ساخته نشود
  await orgMembersService.checkEligibilityService({
    user: { phone },
    organizationId: requestBody.organization_id,
    national_code: requestBody.national_code,
  });

  const user = await usersService.findOrCreateUserByPhone(phone);

  // همان سرویس ثبت درخواست کاربر، با user به‌جای توکن
  const request = await createRequestService({ user, body: requestBody, files });

  logger.info("facility request created manually by staff", {
    requestId: request.id,
    adminId: admin.id,
    userId: user.id,
  });

  return request;
}





/////admin   perfotmance of staff

async function getAdminRequestTimings({ adminId, createdFrom, createdBefore }) {
  return facilityRepo.findAdminRequestTimings({ adminId, createdFrom, createdBefore });
}


module.exports.createRequestService = createRequestService
module.exports.getOrganizationServicesStatus = getOrganizationServicesStatus;
module.exports.getCurrentRequestService = getCurrentRequestService;
module.exports.startResubmitPaymentService = startResubmitPaymentService;
module.exports.resubmitRequestService = resubmitRequestService;
/////staff
module.exports.getAllrequsets = getAllrequsets;
//module.exports.getRequestDetail = getRequestDetail;
module.exports.printRequest  = printRequest ; 
module.exports.getRequestForStaff = getRequestForStaff;
module.exports.markInquiryFinished = markInquiryFinished;
module.exports.getRequestDetailService =  getRequestDetailService;
module.exports.createRequestByStaffService = createRequestByStaffService;
/////admin   perfotmance of staff
module.exports.getAdminRequestTimings = getAdminRequestTimings;
