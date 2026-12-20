const AppError = require('../../config/AppErrore');
const Services = require('./facility-requset.service');


async function getOrganizationServicesController(req, res, next) {
  try {
    const userId = req.user.id; 
    const organizationId = req.params.id;

    const data = await Services.getOrganizationServicesStatus(userId, organizationId);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}


async function createRequestController(req, res, next) {
  try {
    const result = await Services.createRequestService({
      user: req.user,
      body: req.body,
      files: req.files,
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: "کاربر گرامی، درخواست شما ثبت گردید. منتظر اعلام نتیجه باشید.",
    });
  } catch (err) {
    next(err);
  }
}


async function getCurrentRequestController(req,res,next) {
  try{
    const result = await Services.getCurrentRequestService({user:req.user});
    res.status(200).json({success:true  , data : result});

  }
  catch(err){
    next(err);
  }
  
}

async function startResubmitPaymentController(req, res, next) {
  try {
    
    const result = await Services.startResubmitPaymentService({
      user: req.user,
      requestId: req.params.id,
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function resubmitRequestController(req, res, next) {
  try {
    console.log("hiil");
    const result = await Services.resubmitRequestService({
      user: req.user,
      requestId: req.params.id,
      body: req.body,
      files: req.files,
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: "کاربر گرامی، درخواست مجدد شما ثبت گردید. منتظر اعلام نتیجه باشید.",
    });
  } catch (err) {
    next(err);
  }
}






////////staff controller

async function getAllrequestContrller(req, res, next) {
  try {
    const result = await Services.getAllrequsets({
      adminId: req.user.id,
      ...req.queries,
    });

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function requsetDetailController(req,res,next) {
  try{
    const requestId = req.params.id;
    const data = await Services.getRequestDetailService({requestId});
    res.status(200).json({success:true , data});
  }
  catch(err){
    next(err);
  }
  
}


async function printRequest(req,res,next) {
  try{
    await Services.printRequest(req.params.id , req.user.id);
    res.status(200).json({success:true  , data:null });
  }
  catch(err){
    next(err);
  }
}

async function createRequestByStaffController(req, res, next) {
  try {

    console.log("helloworld")
    const result = await Services.createRequestByStaffService({
      admin: req.user,
      body: req.body,
      files: req.files,
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: "درخواست برای متقاضی ثبت شد.",
    });
  } catch (err) {
    next(err);
  }
}


module.exports.getOrganizationServicesController = getOrganizationServicesController;
module.exports.createRequestController = createRequestController;
module.exports.getCurrentRequestController = getCurrentRequestController;
module.exports.startResubmitPaymentController = startResubmitPaymentController;
module.exports.resubmitRequestController = resubmitRequestController; 

///staff

module.exports.getAllrequestContrller = getAllrequestContrller;
module.exports.requsetDetailController = requsetDetailController;
module.exports.printRequest = printRequest;
module.exports.createRequestByStaffController = createRequestByStaffController;