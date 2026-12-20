const AppError = require('../../../config/AppErrore');


function requireAdmin(req,res,next){
const user = req.user;
if(user.role !== 'staff' ){
     return next(new AppError('access denied' , 401));
}

return next();

}


module.exports = requireAdmin;