import "dotenv/config";
import { connectToDatabase } from "./db/dbConfig.js";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import basicsRouter from "./routes/basicsRouter.js";
import courseRoutes from "./routes/courseRoutes.js";

import authenticationRouter from "./routes/authenticationRouter.js";
import { sessionMiddleware, socketWrapper } from "./controllers/session.js";

// load environment variables from .env file
const PORT = process.env.SERVER_PORT;
const FRONTEND_URL = process.env.FRONTEND_URL;
//config
const app = express();
//session
app.use(sessionMiddleware);
//cors
const corsConfig = {
  origin: FRONTEND_URL,
  credentials: true,
};
app.use(cors(corsConfig));
app.use(express.json());
// routes
app.use("/api/", basicsRouter);
app.use("/courses/", courseRoutes);

app.use("/api/auth", authenticationRouter);

// connect to Mongodb
connectToDatabase();
// debug traffic
app.use(function (req, res, next) {
  console.log("Server: HTTP request", req.method, req.url, req.body);
  next();
});

createServer(app).listen(PORT, function (err) {
  if (err) console.log(err);
  else console.log("HTTP server on http://localhost:%s", PORT);
});
