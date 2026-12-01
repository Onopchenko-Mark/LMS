import express from "express";
import cors from "cors";
import mongoose from "mongoose";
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
import noteRouter from "./features/notes/notes.routes.js";

// Builds the Express app. No listen, no DB connection, no side effects on import.
export function createApp({ session }) {
  const app = express();
  // Behind the nginx proxy in production: trust its X-Forwarded-Proto so secure cookies are set.
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  // Container healthcheck: before the session, so it never reads or writes the session store.
  app.get("/api/health", (req, res) => {
    const ok = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
    res.status(ok ? 200 : 503).json({ ok });
  });
  app.use(session);
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true, exposedHeaders: ["Content-Disposition"] }));
  app.use(express.json());

  app.use("/api", authRouter, noteRouter);
  app.use("/api/courses", courseRouter, exerciseRouter, quizRouter, gradebookRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/files", fileRouter);
  app.use("/api/modules", moduleRouter);
  app.use("/api/assignments", assignmentRouter, submissionRouter, gradeRouter);
  app.use("/api/deadlines", deadlineRouter);

  app.use(notFound, errorHandler);
  return app;
}
