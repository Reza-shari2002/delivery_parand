const Services = require("./requests.service");

/*async function eligibilityController(req, res, next) {
  try {


    const organizationId = req.params.id;

    const result = await Services.checkEligibilityService({
      user: req.user,
      organizationId,
      national_code: req.body.national_code,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}*/

//upload members 

async function importRequestsController(req, res, next) {
  try {
  
    const result = await Services.importRequestsFileService
      ({
        adminId: req.user.id,
        organizationId: req.params.id,
        fileBuffer: req.file.buffer,
      });

    return res.status(200).json({
      success: true,
      data: result,
      message: "آپلود اکسل انجام شد",
    });
  } catch (err) {
    next(err);
  }
}


//adminstaff


async function listRequestsController(req, res, next) {
  try {
    const organizationId = req.params.id;
    const filters = {
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    };

    const data = await Services.listRequests(organizationId, filters);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}


async function markRequestAsDeliveredController(req, res, next) {
  try {
    const { id: organizationId, requestId } = req.params;
    const deliveryData = req.body;
    
    const adminId = req.user?.id 
    
    if (!adminId) {
      throw new AppError("احراز هویت ناموفق بود", 401);
    }

    const result = await Services.markRequestAsDelivered(
      organizationId,
      requestId,
      deliveryData,
      adminId
    );

    res.status(200).json({
      success: true,
      message: "درخواست با موفقیت تحویل داده شد",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}


async function recipientLookupController(req, res, next) {
  try {
    const data = await Services.lookupRecipient(req.params.id, req.body.national_code);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}


async function addManualController(req, res, next) {
  try {
    const data = await Services.addRequestManually(req.body);
    return res.status(201).json({ success: true, message: "عضو اضافه شد", data });
  } catch (err) {
    next(err);
  }
}

async function disableReceiveController(req, res, next) {
  try {
    const data = await Services.disableReceive(req.body);
    return res.status(200).json({ success: true, message: "دریافت بسته برای این شخص غیرفعال شد", data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  addManualController,
  disableReceiveController,
  recipientLookupController,
  importRequestsController,listRequestsController  , markRequestAsDeliveredController
};
