import express from "express";
import cors from "cors";
import { notFound, errorHandler } from "./middleware/errors.js";
import authRouter from "./features/auth/auth.routes.js";
import courseRouter from "./features/courses/courses.routes.js";
import announcementRouter from "./features/announcements/announcements.routes.js";
import fileRouter from "./features/files/files.routes.js";
import moduleRouter from "./features/modules/modules.routes.js";
import exerciseRouter from "./features/exercises/exercises.routes.js";
import assignmentRouter from "./features/assignments/assignments.routes.js";
import submissionRouter from "./features/assignments/submissions.routes.js";
import authenticationRouter from "../routes/authenticationRouter.js";
import documentRouter from "../routes/documentRouter.js";
import legacyAssignmentRouter from "../routes/assignmentRouter.js";

// Builds the Express app. No listen, no DB connection, no side effects on import.
export function createApp({ session }) {
  const app = express();
  // Behind the nginx proxy in production: trust its X-Forwarded-Proto so secure cookies are set.
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use(session);
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
  app.use(express.json());
  // Express 5 leaves req.body undefined without a body; legacy handlers destructure it.
  // Remove once every route runs validate() (step 13).
  app.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  app.use("/api", authRouter);
  app.use("/api/courses", courseRouter, exerciseRouter);
  app.use("/api/auth", authenticationRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/files", fileRouter);
  app.use("/api/documents", documentRouter);
  app.use("/api/modules", moduleRouter);
  app.use("/api/assignments", assignmentRouter, submissionRouter, legacyAssignmentRouter);

  app.use(notFound, errorHandler);
  return app;
}
