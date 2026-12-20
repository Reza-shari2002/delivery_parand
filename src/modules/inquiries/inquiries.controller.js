



const Service = require("./inquiries.service");

//staff


async function getStaffRemindersController(req, res, next) {
  try {
    const data = await Service.getStaffReminders(req.user.id);

    return res.status(200).json({
      success: true,
      data,
      message:"موفقیت امیز بود"
    });
  } catch (err) {
    return next(err);
  }
}


async function startInquiryController(req, res, next) {
  try {
    const requestId = req.params.id;
    const adminId = req.user.id;

    const result = await Service.startInquiry(requestId, adminId);

    return res.status(200).json({
      success: true,
      message: result.already_started
        ? "استعلام این درخواست قبلاً شروع شده است"
        : "زمان شروع استعلام با موفقیت ثبت شد",
      data: {
        inquiry_started_at: result.inquiry_started_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}




//inquery controller

async function saveInquiryController(req, res, next) {
  try {
    const result = await Service.saveInquiryService({
      adminId: req.user.id,
      requestId: req.params.id,
      items: req.body.items,
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: "فرم استعلام ثبت شد",
    });
  } catch (err) {
    next(err);
  }
}


async function finishInquiryController(req, res, next) {
  try {
    const requestId = req.params.id;
    const adminId = req.user.id;

    const result = await Service.finishInquiryService({adminId , requestId});


    return res.status(200).json({
      success: true,
      message: 'استعلام به پایان  و نتیجه به کاربر مورد نظر پیامک گردید'

    });
  } catch (err) {
    return next(err);
  }
}
module.exports = { getStaffRemindersController , startInquiryController , saveInquiryController , finishInquiryController};

