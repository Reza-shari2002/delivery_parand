const jwt = require("jsonwebtoken");
require("dotenv").config();

function make_access_token(user) {

  
  return jwt.sign(
    {
      id:user.id,
      phone:user.phone,
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "120m" },
  );
}

function make_access_token_admin(admin) {

  
  return jwt.sign(
    {
      full_name:admin.full_name , 
      id:admin.id,
      role:admin.role,
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "1200m" },
  );
}


module.exports.make_access_token = make_access_token;
module.exports.make_access_token_admin = make_access_token_admin 