import mongoose from "mongoose";
import mime from "mime-types";
import { finished } from "stream/promises";
import { getGridFSBucket } from "../../config/db.js";
import { HttpError } from "../../lib/http-error.js";
import { logger } from "../../lib/logger.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";

// Only these types are shown in the browser; everything else is downloaded.
const INLINE = new Set(["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp", "text/plain"]);
// Source and data files display as plain text; HTML, SVG and XML are downloaded, never rendered.
const TEXT = /^text\/(?!html)|^application\/(json|javascript|node|toml|vnd\.dart|x-(sh|sql|httpd-php|perl|tex))$/;

// The type a file is described and served as, from its name, never the uploader's claim.
// Unknown extensions are text; .ts and .rs are TypeScript and Rust here, not mime-db's video and XML.
export function fileType(filename) {
  const type = /\.(ts|rs)$/i.test(filename) ? "text/plain" : mime.lookup(filename) || "text/plain";
  return TEXT.test(type) ? "text/plain" : type;
}

export const toFileDto = (file) => ({
  _id: file._id,
  filename: file.filename,
  contentType: fileType(file.filename),
  url: `/api/files/${file._id}`,
});

// Deletes GridFS blobs (files and chunks) by id; a blob that is already gone is fine.
function dropBlobs(blobIds) {
  const db = mongoose.connection.db;
  return Promise.all([
    db.collection("fs.files").deleteMany({ _id: { $in: blobIds } }),
    db.collection("fs.chunks").deleteMany({ files_id: { $in: blobIds } }),
  ]);
}

// Stores a multer memory file in GridFS and records it; returns the File document.
// If either step fails, the blob is removed.
export async function uploadFile(uploadedBy, file, location) {
  const stream = getGridFSBucket().openUploadStream(file.originalname);
  try {
    await finished(stream.end(file.buffer));
    return await FileModel.create({ filename: file.originalname, uploadedBy, location, fileId: stream.id });
  } catch (err) {
    await dropBlobs([stream.id]).catch((e) => logger.error({ err: e }, "Could not remove a failed upload"));
    throw err;
  }
}

// Removes files a request stored but could not link; never throws (the caller's error wins).
const discard = (files) =>
  files.length ? removeFiles(files).catch((err) => logger.error({ err }, "Could not remove unlinked uploads")) : undefined;

// Uploads every file for one parent. All or nothing: if one fails, the others are removed
// and the first error is thrown.
export async function storeUploads(uploadedBy, files = [], location) {
  const results = await Promise.allSettled(files.map((file) => uploadFile(uploadedBy, file, location)));
  const failed = results.find((r) => r.status === "rejected");
  if (!failed) return results.map((r) => r.value);
  await discard(results.filter((r) => r.status === "fulfilled").map((r) => r.value));
  throw failed.reason;
}

// Runs `link` (which saves the parent that references the stored files). If it fails, the
// files are removed and the error is rethrown; otherwise returns link's result.
export async function linkOrDiscard(stored, link) {
  try {
    return await link();
  } catch (err) {
    await discard(stored);
    throw err;
  }
}

// Total GridFS bytes of these File docs (each needs fileId); a missing blob counts as 0.
export async function storedBytes(files) {
  const blobs = await mongoose.connection.db
    .collection("fs.files")
    .find({ _id: { $in: files.map((f) => f.fileId) } }, { projection: { length: 1 } })
    .toArray();
  return blobs.reduce((sum, b) => sum + b.length, 0);
}

// Adds new File docs to a parent's File id array; one with the name of a listed file replaces it.
// Returns the replaced files, which the caller removes once the parent is saved.
export async function mergeFiles(ids, added) {
  const replaced = await FileModel.find({ _id: { $in: ids }, filename: { $in: added.map((f) => f.filename) } }, "fileId");
  ids.pull(...replaced.map((f) => f._id));
  ids.push(...added.map((f) => f._id));
  return replaced;
}

// Deletes GridFS blobs, then their File documents, so a failure leaves the File docs in place
// and a retry can finish. A blob that is already gone is fine.
export async function removeFiles(files) {
  await dropBlobs(files.map((f) => f.fileId));
  await FileModel.deleteMany({ _id: { $in: files.map((f) => f._id) } });
}

// RFC 6266: a quoted ASCII fallback plus the exact UTF-8 name (RFC 5987).
function disposition(type, name) {
  const utf8 = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
  return `${type}; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${utf8}`;
}

// Streams a File's blob. Only the frontend may frame it (FileView shows PDFs and text in an iframe);
// other types are also sandboxed and load nothing (a sandboxed PDF breaks Chrome's viewer).
export async function streamFile(file, res) {
  const bucket = getGridFSBucket();
  const blob = await bucket.find({ _id: file.fileId }).next();
  if (!blob) throw new HttpError(404, "File not found");
  const type = fileType(file.filename);
  res.set({
    "Content-Type": type, // Express adds charset=utf-8 to text types
    "Content-Length": blob.length,
    "Content-Disposition": disposition(INLINE.has(type) ? "inline" : "attachment", file.filename),
  });
  const frame = `frame-ancestors ${process.env.FRONTEND_URL}`;
  res.set("Content-Security-Policy", type === "application/pdf" ? frame : `sandbox; default-src 'none'; ${frame}`);
  res.removeHeader("X-Frame-Options");
  bucket.openDownloadStream(blob._id).on("error", () => res.destroy()).pipe(res);
}
