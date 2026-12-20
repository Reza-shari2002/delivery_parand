const prisma = require("../../config/db");
const AppError = require("../../config/AppErrore");



async function findDocumentWithOwner(id) {
  try {
    return await prisma.request_documents.findUnique({
      where: { id: Number(id) },
      select: {
        file_path: true,
        mime_type: true,
        facility_requests: { select: { user_id: true, assigned_admin_id: true } },
      },
    });
  } catch (err) {
    throw new AppError(err.message, 500);
  }
}

module.exports = { findDocumentWithOwner };