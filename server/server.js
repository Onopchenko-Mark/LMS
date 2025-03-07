import "dotenv/config";
import connectToDatabase from "./db/dbConfig.js";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import basicsRouter from "./routes/basicsRouter.js";
import courseRoutes from "./routes/courseRoutes.js";
import authenticationRouter from "./routes/authenticationRouter.js";
import announcementRouter from "./routes/announcmentRoutes.js";
import getSessionConfig from "./controllers/session.js"; // Import the function

// Load environment variables from .env file
const PORT = process.env.SERVER_PORT;
const FRONTEND_URL = process.env.FRONTEND_URL;

// Config
const app = express();

async function startServer() {
  // Wrap in an async function
  // Session (await inside the async function)
  const sessionConfig = await getSessionConfig();
  app.use(sessionConfig);

  // CORS (Configure BEFORE session middleware)
  const corsConfig = {
    origin: FRONTEND_URL,
    credentials: true,
  };
  app.use(cors(corsConfig));

  app.use(express.json());

  // Routes (Now have access to req.session)
  app.use("/api/", basicsRouter);
  app.use("/api/courses", courseRoutes);
  app.use("/api/auth", authenticationRouter);
  app.use("/api/announcements", announcementRouter);

  // Debug traffic
  app.use(function (req, res, next) {
    console.log("Server: HTTP request", req.method, req.url, req.body);
    next();
  });

  createServer(app).listen(PORT, function (err) {
    if (err) console.log(err);
    else {
      // Database connection
      connectToDatabase();
      console.log("HTTP server on http://localhost:%s", PORT);
    }
  });
}

startServer(); // Call the async function to start the server
