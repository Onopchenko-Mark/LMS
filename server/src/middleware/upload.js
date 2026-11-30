import multer from "multer";

// The one multer factory: files stay in memory for the handler to check and store;
// an oversize file is a 413 and any other multer error a 400 (errors.js).
export const upload = ({ maxSize }) => multer({ storage: multer.memoryStorage(), limits: { fileSize: maxSize } });
