const VALID_EXTENSIONS = new Set(["py", "js", "java"]);
const VALID_MIME_TYPES = new Set([
  "text/x-python-script",
  "application/javascript",
  "text/x-java-source",
]);

/**
 * Determines if an uploaded file is a valid coding file.
 * @param {Express.Multer.File} file - The uploaded file object from Multer.
 * @returns {boolean} - Returns true if the file is a valid coding file, otherwise false.
 */
function isCodingFile(file) {
  if (!file) return false;
  const extension = file.originalname.split(".").pop();
  const mimeType = file.mimetype;

  return VALID_MIME_TYPES.has(mimeType) && VALID_EXTENSIONS.has(extension);
}

export default isCodingFile;
