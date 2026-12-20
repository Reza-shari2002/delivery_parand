const AppError = require("../config/AppErrore");
const logger = require("../config/logger")

function validate_body(schema) {
  return (req, res, next) => {


      const body = req.body;
      if (!body) {
      return next(new AppError( "body required", 400));
      }
    
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const message = error.details.map((detail) => detail.message).join(", ");
      return next(new AppError(message, 400));
    }

    // مقدار trim‌شده و اعتبارسنجی‌شده را به ادامهٔ مسیر می‌دهیم
    req.body = value;
    next();
  };
}



function validate_params(schema){
  return (req,res,next)=>{
      const params = req.params;

      if (!params) {
              return next(new AppError( "params required", 400));

      }
      const { error, value } = schema.validate(params, { convert: true });
      if (error) {
        logger.error(`validation query : ${error.details[0].message}`);
        console.log(`validation body :  ${error.details[0].message}`);
        return next(new AppError(error.details[0].message, 400));
      }
      req.params = value; 
      return next();

  }
}


function validate_query(schema){
  return (req,res,next)=>{
      const query = req.query;

      if (!query) {
              return next(new AppError( "query required", 400));

      }
      const { error, value } = schema.validate(query, { convert: true });
      if (error) {
        logger.error(`validation query : ${error.details[0].message}`);
        console.log(`validation body :  ${error.details[0].message}`);
        return next(new AppError(error.details[0].message, 400));
      }
      req.queries = value; 
      return next();

  }
}

module.exports.validate_body = validate_body;
module.exports.validate_params = validate_params;
module.exports.validate_query = validate_query;