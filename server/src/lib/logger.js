import pino from "pino";

// JSON lines on stdout. Tests stay quiet unless LOG_LEVEL is set explicitly.
// Errors keep only name, message, code and stack: their other fields may carry request data.
export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
  formatters: { level: (label) => ({ level: label }) },
  timestamp: pino.stdTimeFunctions.isoTime,
  serializers: { err: ({ name, message, code, stack }) => ({ name, message, code, stack }) },
});
