const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const AppError = require("../../config/AppErrore");
const { object } = require("joi");

const repo = require("./files.reposetory");

const ROOT_DIR = path.join(process.cwd(), "storage", "private");
const BASE_DIR = path.join(ROOT_DIR, "facility-documents");

async function saveRequestImages({ files, kinds }) {
  const written = [];
  try {
    const now = new Date();
    const subDir = path.join(
      "facility-documents",
      String(now.getFullYear()),
      String(now.getMonth() + 1).padStart(2, "0")
    );
    const absoluteDir = path.join(ROOT_DIR, subDir);
    await fs.promises.mkdir(absoluteDir, { recursive: true });


    
    for (const [field, docType] of Object.entries(kinds)) {
      const file = files[field][0];
      const fileName = `${crypto.randomBytes(16).toString("hex")}.${file.detectedExt}`;

      await fs.promises.writeFile(path.join(absoluteDir, fileName), file.buffer, {
        flag: "wx",
      });

      written.push({
        doc_type: docType,
        file_path: path.posix.join(subDir.replace(/\\/g, "/"), fileName),
        mime_type: file.detectedMime,
        file_size: file.size,
      });
    }

    return written;
  } catch (err) {
    await removeFiles(written.map((f) => f.file_path));
    throw new AppError("خطا در ذخیره تصاویر", 500);
  }
}


async function removeFiles(relativePaths) {
  await Promise.all(
    relativePaths.map((p) =>
      fs.promises.unlink(path.join(ROOT_DIR, p)).catch(() => {})
    )
  );
}




////read file

function resolveStoredPath(relativePath) {
  const root = path.resolve(ROOT_DIR);
  const absolute = path.resolve(root, relativePath);

  if (!absolute.startsWith(root + path.sep)) {
    throw new AppError("فایل یافت نشد", 404);
  }
  return absolute;
}

async function getFileForAccessService({ user, fileId }) {
  const doc = await repo.findDocumentWithOwner(fileId);
  if (!doc) {
    throw new AppError("فایل یافت نشد", 404);
  }

  const request = doc.facility_requests;
  let allowed = false;

  if (user.role === "super") {
    allowed = true;
  } else if (user.role === "staff") {
    allowed = request.assigned_admin_id === user.id;
  } else {
    allowed = request.user_id === user.id;
  }

  // عدم دسترسی هم «یافت نشد» است تا کسی با حدس زدن شناسه، وجود فایل را نفهمد
  if (!allowed) {
    throw new AppError("فایل یافت نشد", 404);
  }

  return { absolutePath: resolveStoredPath(doc.file_path), mime_type: doc.mime_type };
}




module.exports = { saveRequestImages, removeFiles , getFileForAccessService };