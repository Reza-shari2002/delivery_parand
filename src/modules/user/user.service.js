const pool = require("../../config/db");
const AppError = require("../../config/AppErrore");
const userRepo = require("./user.reposetory");

const {normalizeText , normalizeDigits} = require('../../utils/text');

async function completeProfile_service(userId, payload) {
  const connection = await pool.getConnection();
  try {
    const result = await userRepo.updateUserProfile(connection, userId, {
      fullName: payload.full_name,
      nationalCode: payload.national_code, // اگر نفرستاده باشد، undefined خواهد بود
    });

    if (result.affectedRows === 0) {
      throw new AppError("کاربر یافت نشد.", 404);
    }

    const updated = await userRepo.findUserById(connection, userId);
    return updated;
  } finally {
    connection.release();
  }
}

async function getProfile_service(userId) {
  const connection = await pool.getConnection();
  try {
    const user = await userRepo.findUserById(connection, userId);
    
    if (!user) {
      throw new AppError("کاربر یافت نشد.", 404);
    }

    return user;
  } finally {
    connection.release();
  }
}




async function listuersService({  page, limit, search }) {
 

  const q = search ? normalizeText(normalizeDigits(search)) : undefined;
  const { rows, total } = await userRepo.listusers({  page, limit, search: q });

  return {
    users: rows.map((m) => ({
      id: m.id,
      national_code: m.national_code,
      full_name: m.full_name,
      phone: m.phone,
      created_at: m.created_at,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function findOrCreateUserByPhone(phone) {
  return userRepo.findOrCreateUserByPhone(phone);
}


module.exports = { completeProfile_service , getProfile_service  , listuersService  , findOrCreateUserByPhone };
