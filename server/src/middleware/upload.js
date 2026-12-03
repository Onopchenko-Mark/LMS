import multer from "multer";

// The one multer factory: files stay in memory for the handler to check and store;
// an oversize file is a 413 and any other multer error a 400 (errors.js). Browsers send
// filenames as raw UTF-8, which multer would decode as latin1.
// The production proxy refuses request bodies over 10 MB, so one file stays under that.
export const MAX_UPLOAD = 9 * 1024 * 1024;
export const MAX_FILES = 5; // per request, on the "files" field
export const upload = ({ maxSize = MAX_UPLOAD } = {}) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: maxSize }, defParamCharset: "utf8" });
