const { json } = require("express");
const AppError = require("../config/AppErrore");
const logger = require("../config/logger");

function checkbody_query(item, schema) {
  if (item === "login") {
    return async function (req, res, next) {
      const body = req.body;

      if (!body) {
        return res.status(400).json({ message: " request must have body" });
      }
      const { user_info } = req.body;

      if (!user_info) {
        return res
          .status(400)
          .json({ message: "بدنه درخواست باید شامل user_info باشد." });
      }

      const { error, value } = schema.validate(user_info);
      if (error) {
        console.log(`validation body :  ${error.details[0].message}`);
        return next(new AppError("login data wrong", 400));
      }

      next();
    };
  }
  
  else if (item === "send_otp") {
    return async function (req, res, next) {
      const body = req.body;

      if (!body) {
        return res.status(400).json({ message: " request must have body" });
      }
      



      const { error, value } = schema.validate(body);
      if (error) {
        console.log(`validation body :  ${error.details[0].message}`);
        return next(new AppError("login data wrong", 400));
      }
      req.phone_number = value.phone_number

      next();
    };
  }
  else if(item === "verify-otp"){
    return async (req,res,next)=>{

      const body = req.body;
      if (!body) {
        return res.status(400).json({ message: " request must have body" });
      }

      const { error, value } = schema.validate(body);
      if (error) {
        console.log(`validation body :  ${error.details[0].message}`);
        return next(new AppError("login data wrong", 400));
      }
      req.body = value;

      next();

    }
  }
}

module.exports = checkbody_query;
