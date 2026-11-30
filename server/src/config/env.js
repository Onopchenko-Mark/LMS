import { logger } from "../lib/logger.js";

// Fail fast with a clear message when required environment variables are missing.
export const MONGO_URI_VARS = {
  development: "MONGO_URI_DEV",
  test: "MONGO_URI_TEST",
  production: "MONGO_URI_PROD",
};

export default function checkEnv() {
  const env = process.env.NODE_ENV || "development";
  const mongoVar = MONGO_URI_VARS[env];
  if (!mongoVar) {
    logger.fatal(
      `Invalid NODE_ENV "${env}". Use one of: ${Object.keys(MONGO_URI_VARS).join(", ")}.`
    );
    process.exit(1);
  }

  const required = ["SERVER_PORT", "FRONTEND_URL", "SESSION_SECRET", mongoVar];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    logger.fatal(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        "Copy server/.env.example to server/.env and fill them in."
    );
    process.exit(1);
  }
  if (!process.env.PISTON_URL) logger.warn("PISTON_URL is not set: running exercise code is disabled");
}
