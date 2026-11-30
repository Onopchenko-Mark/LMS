import mongoose from "mongoose";
import mime from "mime-types";
import { finished } from "stream/promises";
import { getGridFSBucket } from "../../config/db.js";
import { HttpError } from "../../lib/http-error.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";

// Only these types are shown in the browser; everything else is downloaded (H3).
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

// Stores a multer memory file in GridFS and records it; returns the File document.
export async function uploadFile(uploadedBy, file, location) {
  const stream = getGridFSBucket().openUploadStream(file.originalname);
  await finished(stream.end(file.buffer));
  return FileModel.create({ filename: file.originalname, uploadedBy, location, fileId: stream.id });
}

// Adds new File docs to a parent's File id array; one with the name of a listed file replaces it.
// Returns the replaced files, which the caller removes once the parent is saved.
export async function mergeFiles(ids, added) {
  const replaced = await FileModel.find({ _id: { $in: ids }, filename: { $in: added.map((f) => f.filename) } }, "fileId");
  ids.pull(...replaced.map((f) => f._id));
  ids.push(...added.map((f) => f._id));
  return replaced;
}

// Deletes File documents and their GridFS blobs; a blob that is already gone is fine.
export async function removeFiles(files) {
  const blobIds = files.map((f) => f.fileId);
  const db = mongoose.connection.db;
  await Promise.all([
    db.collection("fs.files").deleteMany({ _id: { $in: blobIds } }),
    db.collection("fs.chunks").deleteMany({ files_id: { $in: blobIds } }),
    FileModel.deleteMany({ _id: { $in: files.map((f) => f._id) } }),
  ]);
}

// RFC 6266: a quoted ASCII fallback plus the exact UTF-8 name (RFC 5987).
function disposition(type, name) {
  const utf8 = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
  return `${type}; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${utf8}`;
}

// Streams a File's blob. Non-PDF responses get CSP sandbox (a sandboxed PDF breaks Chrome's viewer).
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
  if (type !== "application/pdf") res.set("Content-Security-Policy", "sandbox");
  bucket.openDownloadStream(blob._id).on("error", () => res.destroy()).pipe(res);
}
