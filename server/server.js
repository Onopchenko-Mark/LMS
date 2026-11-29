import "dotenv/config";
import checkEnv from "./utils/checkEnv.js";
import {
  connectToDatabase,
  disconnectFromDatabase,
  dropDatabase,
} from "./db/dbConfig.js";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import basicsRouter from "./routes/basicsRouter.js";
import courseRouter from "./routes/courseRouter.js";
import authenticationRouter from "./routes/authenticationRouter.js";
import announcementRouter from "./routes/announcementRouter.js";
import documentRouter from "./routes/documentRouter.js";
import getSessionConfig from "./controllers/session.js"; // Import the function
import { Server as SocketIOServer } from "socket.io"; // Import Socket.IO
import setupSocket from "./Sockets/documentSockets.js";
import moduleRouter from "./routes/moduleRouter.js";
import exerciseRoutes from "./routes/exercises.routes.js";
import assignmentRouter from "./routes/assignmentRouter.js";

checkEnv();

// Load environment variables from .env file
const PORT = process.env.SERVER_PORT;
const FRONTEND_URL = process.env.FRONTEND_URL;

// Config
export const app = express();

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
  app.use("/api/courses", courseRouter);
  app.use("/api/auth", authenticationRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/documents", documentRouter);
  app.use("/api/modules", moduleRouter);
  app.use(exerciseRoutes);
  app.use("/api/assignments", assignmentRouter);

  // debug traffic
  app.use(function (req, res, next) {
    if (process.env.NODE_ENV == "test") {
      console.log(
        "Server logs: HTTP ",
        req.method,
        req.url,
        req.body,
        req.session.user
      );
    }
    next();
  });

  // Setup Socket server with CORS for frontend communication
  const http = createServer(app);
  const io = new SocketIOServer(http, {
    // Use the imported SocketIOServer class
    cors: {
      origin: FRONTEND_URL, // Use FRONTEND_URL here
      methods: ["GET", "POST"],
      credentials: true,
    },
  });
  // Initialize Socket.io event handling for docs collabs
  setupSocket(io, sessionConfig); // Initialize socket handling

  //for integration debug only
  app.get("/integration/", async function (req, res, next) {
    if (process.env.NODE_ENV == "test") {
      await dropDatabase();
      console.log("database dropped");
    }
    return res.json();
  });

  http.listen(PORT, async function (err) {
    if (err) {
      console.log(err);
    } else {
      await connectToDatabase();
      console.log("HTTP server on http://localhost:%s", PORT);
    }
  });
}

startServer(); // Call the async function to start the server
