import multer from "multer";

// The one multer factory: files stay in memory for the handler to check and store;
// an oversize file is a 413 and any other multer error a 400 (errors.js). Browsers send
// filenames as raw UTF-8, which multer would decode as latin1.
export const upload = ({ maxSize }) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: maxSize }, defParamCharset: "utf8" });
