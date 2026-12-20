// reminders.service.js
const inquiriessRepository = require("./inquiries.reposetory");
const facilityRequestRepo = require("../facility-requset/facility-request.reposetory");

const facilityService = require("../facility-requset/facility-requset.service");
const appointmentsService = require("../appointments/appointments.service");
const notificationsService = require("../notification/notification.service");
const { toJalaliString } = require("../../utils/jalali");

const AppError = require("../../config/AppErrore")

const PARTY_FA = { borrower: "وام‌گیرنده", guarantor1: "ضامن اول", guarantor2: "ضامن دوم" };
const ITEM_FA = { cheque: "چک", facility: "تسهیلات" };

const SUCCESS_MESSAGE =
  "استعلام و مدارک شما صحیح بوده است؛ برای مراجعه در تاریخ و ساعت تعیین‌شده در بانک حضور داشته باشید.";

//reminder service
async function getStaffReminders(adminId) {
  return inquiriessRepository.getStaffReminders(Number(adminId));
}



//startinquery service 

async function startInquiry(requestId, adminId) {
  const request = await facilityRequestRepo.getFacilityRequestById(requestId);

  // ۱. وجود درخواست
  if (!request) {
    throw new AppError("درخواست مورد نظر یافت نشد", 404);
  }

  // ۲. بررسی اینکه درخواست به این ادمین واگذار شده یا نه
  if (request.assigned_admin_id !== Number(adminId)) {
    throw new AppError("شما مجاز به شروع استعلام این درخواست نیستید", 403);
  }

  // ۳. اگر استعلام قبلاً تمام شده باشد
  if (request.inquiry_finished_at) {
    const finishedDate = new Date(request.inquiry_finished_at).toLocaleDateString("fa-IR");
    throw new AppError(
      `این درخواست یک بار در تاریخ ${finishedDate} استعلام شده است و امکان استعلام مجدد وجود ندارد`,
      400
    );
  }

  if (request.inquiry_started_at) {
    return {
      already_started: true,
      inquiry_started_at: request.inquiry_started_at,
    };
  }

  const updatedRequest = await facilityRequestRepo.startInquiry(requestId);
  return {
    already_started: false,
    inquiry_started_at: updatedRequest.inquiry_started_at,
  };
}


/// inquery service

function buildErrorMessage(item) {
  const amount = Number(item.amount).toLocaleString("fa-IR");
  const quantity = Number(item.quantity).toLocaleString("fa-IR");
  if(item.bank_name === '404' && item.amount === 404 && item.quantity === 404){
    return ("مدارک ارسالی دارای نقص بوده");
  }

  return `${ITEM_FA[item.item_type]} ${PARTY_FA[item.party]} تایید نشد؛ بانک ${item.bank_name}، مبلغ ${amount}، تعداد ${quantity}`.slice(0, 255);
}


async function saveInquiryService({ adminId, requestId, items }) {
  const request = await facilityService.getRequestForStaff({ requestId, adminId });

  if (request.inquiry_finished_at) {
    throw new AppError("استعلام این درخواست پایان یافته است", 409);
  }
  if (!request.inquiry_started_at) {
    throw new AppError("ابتدا استعلام را شروع کنید", 409);
  }

  // با تعیین نوبت، فرم قفل می‌شود تا نوبت یک درخواست ردشده در تقویم نماند
  const appointment = await appointmentsService.getAppointmentForRequest(request.id);
  if (appointment) {
    throw new AppError("پس از تعیین تاریخ مراجعه، فرم استعلام قابل ویرایش نیست", 409);
  }

  const failedItems = items.filter((i) => !i.is_approved);
  const status = failedItems.length === 0 ? "approved" : "rejected";

  const results =
    status === "approved"
      ? [{ result_type: "success", party: null, item_type: null, message: SUCCESS_MESSAGE }]
      : failedItems.map((i) => ({
          result_type: "error",
          party: i.party,
          item_type: i.item_type,
          message: buildErrorMessage(i),
        }));

  await inquiriessRepository.saveInquiry({ requestId: request.id, items, results, status });

  return {
    request_id: request.id,
    status,
    result_type: status === "approved" ? "success" : "error",
    messages: results.map((r) => r.message),
  };
}


//finish inquery


function buildResultSms({ approved, appointment, errors }) {
  if (approved) {
    return `متقاضی گرامی،

استعلام اولیه شما مورد تأیید قرار گرفت. جهت تشکیل پرونده، در تاریخ ${toJalaliString(appointment.date)} ساعت ${appointment.time} به همراه ضامنین و مدارک زیر به باجه ناحیه صنعتی مراجعه فرمایید:

۱. اصل کارت ملی
۲. گواهی اشتغال به کار
۳. فیش حقوقی
۴. گواهی محل سکونت و اسکان

باجه ناحیه صنعتی پست بانک`;

  }

  return `کاربر گرامی، درخواست تسهیلات شما تایید نشد: ${errors.join(" | ")}`.slice(0, 500);

}


async function finishInquiryService({ adminId, requestId }) {

  const request = await facilityService.getRequestForStaff({ requestId, adminId });

  if (request.inquiry_finished_at) {
    throw new AppError("استعلام این درخواست قبلاً پایان یافته است", 409);
  }
  if (request.status !== "approved" && request.status !== "rejected") {
    throw new AppError("ابتدا فرم استعلام را ثبت کنید", 409);
  }

  const approved = request.status === "approved";
  let appointment = null;
  let errors = [];

  if (approved) {
    appointment = await appointmentsService.getAppointmentForRequest(request.id);
    if (!appointment) {
      throw new AppError("ابتدا تاریخ مراجعه را مشخص کنید", 409);
    }
  } else {
    errors = await inquiriessRepository.findErrorMessages(request.id);
  }
  
  // اول ثبت پایان در دیتابیس (کاربر نتیجه را فقط بعد از این می‌بیند)، بعد پیامک
  const finishedAt = await facilityService.markInquiryFinished({ requestId: request.id, adminId });
  if (!finishedAt) {
    throw new AppError("استعلام این درخواست قبلاً پایان یافته است", 409);
  }

 // const smsSent = await notificationsService.sendResultSms({

  await notificationsService.sendResultMessage(request.users.phone , request.id  , buildResultSms({ approved, appointment, errors }));

  

  return {
    request_id: request.id,
    status: request.status,
    inquiry_finished_at: finishedAt,
  };
}
module.exports = { getStaffReminders  , startInquiry , saveInquiryService , finishInquiryService};

