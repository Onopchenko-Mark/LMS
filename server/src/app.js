import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { rateLimit, MemoryStore } from "express-rate-limit";
import { onResetRateLimits } from "./lib/rateLimit.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import authRouter from "./features/auth/auth.routes.js";
import courseRouter from "./features/courses/courses.routes.js";
import announcementRouter from "./features/announcements/announcements.routes.js";
import fileRouter from "./features/files/files.routes.js";
import moduleRouter from "./features/modules/modules.routes.js";
import exerciseRouter from "./features/exercises/exercises.routes.js";
import quizRouter from "./features/quizzes/quizzes.routes.js";
import assignmentRouter from "./features/assignments/assignments.routes.js";
import submissionRouter from "./features/assignments/submissions.routes.js";
import gradeRouter from "./features/assignments/grades.routes.js";
import gradebookRouter from "./features/gradebook/gradebook.routes.js";
import deadlineRouter from "./features/deadlines/deadlines.routes.js";

// API requests per minute per client address: room for gradebook and dashboard bursts.
export const API_LIMIT = 600;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Builds the Express app. No listen, no DB connection, no side effects on import.
export function createApp({ session, apiLimit = API_LIMIT }) {
  const app = express();
  app.disable("x-powered-by");
  // The API answers JSON and files, never pages: responses load nothing and nothing may frame them
  // (streamFile relaxes framing for files). The frontend is same-site (api.coursenest.dev, or another
  // localhost port in dev), so same-site CORP still lets it show files in <img>. nginx-proxy already
  // sends HSTS.
  app.use(
    helmet({
      contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: "same-site" },
      xFrameOptions: { action: "deny" },
      strictTransportSecurity: false,
    })
  );
  // Behind the nginx proxy in production: trust its X-Forwarded-Proto so secure cookies are set.
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  // Container healthcheck: before the session, so it never reads or writes the session store.
  app.get("/api/health", (req, res) => {
    const ok = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
    res.status(ok ? 200 : 503).json({ ok });
  });
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true, exposedHeaders: ["Content-Disposition"] }));
  // Every other API request counts (preflights end in cors). After cors so the browser can read the 429,
  // before the session so a flood never reaches the session store.
  const store = new MemoryStore();
  onResetRateLimits(() => store.resetAll());
  const message = { message: "Too many requests, try again in a minute" };
  app.use("/api", rateLimit({ windowMs: 60000, limit: apiLimit, store, standardHeaders: "draft-8", legacyHeaders: false, message }));
  // CSRF: the SameSite=Lax cookie already stays off cross-site posts; as a second check, a browser
  // request that changes state must come from the frontend (browsers always send Origin on those).
  app.use("/api", (req, res, next) => {
    const origin = req.get("Origin");
    if (SAFE_METHODS.has(req.method) || !origin || origin === process.env.FRONTEND_URL) return next();
    res.status(403).json({ message: "Cross-site request refused" });
  });
  app.use(session);
  app.use(express.json());

  app.use("/api", authRouter);
  app.use("/api/courses", courseRouter, exerciseRouter, quizRouter, gradebookRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/files", fileRouter);
  app.use("/api/modules", moduleRouter);
  app.use("/api/assignments", assignmentRouter, submissionRouter, gradeRouter);
  app.use("/api/deadlines", deadlineRouter);

  app.use(notFound, errorHandler);
  return app;
}
