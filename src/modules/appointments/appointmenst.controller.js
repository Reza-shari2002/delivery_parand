const Services = require("./appointments.service");

async function getAvailableDaysController(req, res, next) {
  try {
    const result = await Services.getAvailableDaysService({
      from: req.queries.from,
      to: req.queries.to,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function assignAppointmentController(req, res, next) {
  try {
    const result = await Services.assignAppointmentService({
      adminId: req.user.id,
      requestId: req.params.id,
      calendarDayId: req.body.calendar_day_id,
      time: req.body.time,
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: "تاریخ مراجعه ثبت شد",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAvailableDaysController, assignAppointmentController };