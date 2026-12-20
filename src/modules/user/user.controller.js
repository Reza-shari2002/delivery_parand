const Service = require("./user.service");

async function completeProfile_controller(req, res, next) {
  try {
    const userId = req.user.id; // از JWT
    const user = await Service.completeProfile_service(userId, req.body);

    return res.status(200).json({
      success: true,
      message: "اطلاعات با موفقیت ثبت شد.",
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}


async function getProfile_controller(req, res, next) {
  try {
    const userId = req.user.id; // برگرفته از توکن لاگین

    const user = await Service.getProfile_service(userId);

    return res.status(200).json({
      success: true,
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}


async function listusersController(req, res, next) {
  try {
    const result = await Service.listuersService({
      page: req.queries.page,
      limit: req.queries.limit,
      search: req.queries.search,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}




module.exports = { completeProfile_controller , getProfile_controller ,listusersController};

