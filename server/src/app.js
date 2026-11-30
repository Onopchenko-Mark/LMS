import express from "express";
import cors from "cors";
import { dropDatabase } from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import basicsRouter from "../routes/basicsRouter.js";
import courseRouter from "../routes/courseRouter.js";
import authenticationRouter from "../routes/authenticationRouter.js";
import announcementRouter from "../routes/announcementRouter.js";
import documentRouter from "../routes/documentRouter.js";
import moduleRouter from "../routes/moduleRouter.js";
import exerciseRoutes from "../routes/exercises.routes.js";
import assignmentRouter from "../routes/assignmentRouter.js";

// Builds the Express app. No listen, no DB connection, no side effects on import.
export function createApp({ session }) {
  const app = express();
  app.use(session);
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
  app.use(express.json());
  // Express 5 leaves req.body undefined without a body; legacy handlers destructure it.
  // Remove once every route runs validate() (step 13).
  app.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  app.use("/api/", basicsRouter);
  app.use("/api/courses", courseRouter);
  app.use("/api/auth", authenticationRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/documents", documentRouter);
  app.use("/api/modules", moduleRouter);
  app.use(exerciseRoutes);
  app.use("/api/assignments", assignmentRouter);

  // Selenium reset hook; deleted in step 3.
  app.get("/integration/", async (req, res) => {
    if (process.env.NODE_ENV == "test") await dropDatabase();
    res.json();
  });

  app.use(notFound, errorHandler);
  return app;
}
