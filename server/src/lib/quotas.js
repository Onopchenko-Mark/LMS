import mongoose from "mongoose";
import { FileModel } from "../../models/courseSchemas/fileSchema.js";
import { storedBytes } from "../features/files/files.service.js";
import { HttpError } from "./http-error.js";
import { logger } from "./logger.js";
import { rateLimit } from "./rateLimit.js";

const MiB = 1024 * 1024;
// Per-user and per-course caps that keep one account from filling the database.
// Mutable so tests can lower a limit and restore it.
export const limits = {
  maxOwnedCourses: 20,
  maxModulesPerCourse: 100,
  // Largest course document (its ops as JSON, UTF-8). Changes arrive in many small messages, so the
  // socket message limit does not bound it; the editor keeps documents under 3 MiB
  // (client/src/utils/documentLimits.ts).
  maxDocumentBytes: 4 * MiB,
  userUploadBytes: 50 * MiB,
  storageSoftLimitBytes: Number(process.env.STORAGE_SOFT_LIMIT_MB || 0) * MiB, // 0: guard off
};

const perUser = (limit, windowMs, message) => rateLimit({ limit, windowMs, key: (req) => req.user._id, message });
export const courseCreateLimit = perUser(10, 60 * 60000, "Too many new courses, try again later");
export const uploadLimit = perUser(30, 10 * 60000, "Too many uploads, try again in a few minutes");

// dataSize + indexSize of the app database, refreshed at most once a minute.
let cache = { at: 0, bytes: 0 };
export const resetStorageCache = () => (cache = { at: 0, bytes: 0 });
export async function storageFull() {
  if (!limits.storageSoftLimitBytes) return false;
  if (Date.now() - cache.at > 60000) {
    const { dataSize, indexSize } = await mongoose.connection.db.stats();
    cache = { at: Date.now(), bytes: dataSize + indexSize };
    if (cache.bytes >= limits.storageSoftLimitBytes)
      logger.error({ bytes: cache.bytes }, "Database storage over STORAGE_SOFT_LIMIT_MB; growth refused");
  }
  return cache.bytes >= limits.storageSoftLimitBytes;
}
// The cached answer, for callers that cannot wait (document changes); refreshes it in the background.
export function storageFullCached() {
  storageFull().catch((err) => logger.error(err));
  return limits.storageSoftLimitBytes > 0 && cache.bytes >= limits.storageSoftLimitBytes;
}
export async function assertStorageAvailable() {
  if (await storageFull()) throw new HttpError(507, "Storage is almost full. Try again later.");
}
// Middleware form, for routes that grow the database without files (course, module and exercise creation).
export const storageGuard = async (req, res, next) => {
  await assertStorageAvailable();
  next();
};

// After multer: refuses the request before anything is stored when the database is nearly full
// or the uploader's files would pass their quota. A same-name replacement counts in full.
export async function uploadQuota(req, res, next) {
  const files = Array.isArray(req.files) ? req.files : Object.values(req.files ?? {}).flat();
  const incoming = files.reduce((n, f) => n + f.size, 0);
  if (!incoming) return next();
  await assertStorageAvailable();
  if ((await storedBytes(await FileModel.find({ uploadedBy: req.user._id }, "fileId"))) + incoming > limits.userUploadBytes)
    throw new HttpError(403, `This upload would exceed your ${limits.userUploadBytes / MiB} MB storage quota. Delete some files first.`);
  next();
}
