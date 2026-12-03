import { HttpError } from "../lib/http-error.js";
import { logger } from "../lib/logger.js";
import { MAX_FILES } from "./upload.js";

export function notFound(req, res) {
  res.status(404).json({ message: "Not found" });
}

// [status, message] for expected errors; a null message keeps err.message.
function classify(err) {
  if (err instanceof HttpError) return [err.status, null];
  if (err.name === "ZodError") return [400, err.issues[0]?.message ?? "Invalid input"];
  if (err.name === "CastError" || err.name === "ValidationError") return [400, null];
  if (err.code === 11000) return [409, "Already exists"];
  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") return [413, "File too large"];
    // array("files", MAX_FILES) reports a file past the count as an unexpected "files" field.
    if (err.code === "LIMIT_UNEXPECTED_FILE" && err.field === "files") return [400, `You can upload up to ${MAX_FILES} files at a time.`];
    return [400, null];
  }
  if (err.type === "entity.parse.failed") return [400, "Malformed JSON"];
  if (err.expose) return [err.status, null]; // other http-errors 4xx: 413 body, 415 charset
  return [500, "Internal server error"];
}

// Express 5 forwards thrown errors and rejected promises here (it needs all 4 arguments).
export function errorHandler(err, req, res, next) {
  const [status, message] = classify(err);
  // Never the body, cookies or headers: they can hold passwords and session ids.
  // HttpErrors are deliberate (e.g. a 503 the code runner already logged), so only surprises are logged.
  if (status >= 500 && !(err instanceof HttpError)) logger.error({ err, method: req.method, path: req.path }, "Unhandled error");
  if (res.headersSent) {
    // A legacy double send: the first response is complete, only its end may be held
    // back by express-session's store.touch. Anything else (e.g. a failed file stream)
    // is a truncated response, so drop the socket.
    if (err.code !== "ERR_HTTP_HEADERS_SENT" && !res.writableEnded) res.destroy();
    return;
  }
  res.status(status).json({ message: message ?? err.message, issues: err.issues });
}
