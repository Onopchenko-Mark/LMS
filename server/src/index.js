import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import checkEnv from "./config/env.js";
import { connectToDatabase } from "./config/db.js";
import { createSessionMiddleware } from "./config/session.js";
import { createApp } from "./app.js";
import { attachSockets, SOCKET_OPTIONS } from "./features/documents/documents.socket.js";
import { logger } from "./lib/logger.js";

checkEnv();
const client = await connectToDatabase();
logger.info("MongoDB connected");

const session = createSessionMiddleware(client);
const http = createServer(createApp({ session }));
const cors = { origin: process.env.FRONTEND_URL, methods: ["GET", "POST"], credentials: true };
attachSockets(new Server(http, { cors, ...SOCKET_OPTIONS }), session);
http.listen(process.env.SERVER_PORT, () => logger.info("HTTP server on port %d", http.address().port));
