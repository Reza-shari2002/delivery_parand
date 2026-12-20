const AppError = require("../../config/AppErrore");
const repo = require("./reports.reposetory");
//const { tehranDayStart, addDays, dateToString } = require("../../utils/date");
const {tehranDayStart , addDays , dateToString}  = require("../../utils/date");
const toNumber = (v) => (v === null || v === undefined ? null : Number(v)); // BigInt در JSON نمی‌نشیند


function mapListRow(r) {
  return {
    id: r.id,
    attempt_no: r.attempt_no,
    round_no: r.round_no,
    status: r.status,
    organization: r.organizations,
    member: r.organization_members,
    assigned_admin: r.admins,
    created_at: r.created_at,
    first_viewed_at: r.first_viewed_at,
    printed_at: r.printed_at,
    inquiry_started_at: r.inquiry_started_at,
    inquiry_finished_at: r.inquiry_finished_at,
  };
}

async function listRequestsService(filters) {
  const { from, to, page, limit } = filters;

  if (from && to && to < from) {
    throw new AppError("بازه تاریخ نامعتبر است", 400);
  }

  const { rows, total } = await repo.listRequests({
    page,
    limit,
    organizationId: filters.organization_id,
    nationalCode: filters.national_code,
    status: filters.status,
    assignedAdminId: filters.assigned_admin_id,
    inquiryFinished: filters.inquiry_finished,
    createdFrom: from ? tehranDayStart(from) : undefined,
    createdBefore: to ? tehranDayStart(addDays(to, 1)) : undefined,
  });

  return {
    requests: rows.map(mapListRow),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}






async function getRequestDetailService({ requestId }) {
  const data = await repo.findRequestDetail(requestId);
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
      user_viewed_at : r.user_viewed_at , 
      printed_at: r.printed_at,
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




module.exports.listRequestsService = listRequestsService;
module.exports.getRequestDetailService = getRequestDetailService;