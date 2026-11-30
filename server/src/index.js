import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import checkEnv from "./config/env.js";
import { connectToDatabase } from "./config/db.js";
import { createSessionMiddleware } from "./config/session.js";
import { createApp } from "./app.js";
import { attachSockets } from "./features/documents/documents.socket.js";

checkEnv();
const client = await connectToDatabase();
console.log("MongoDB connected");

const session = createSessionMiddleware(client);
const http = createServer(createApp({ session }));
const cors = { origin: process.env.FRONTEND_URL, methods: ["GET", "POST"], credentials: true };
attachSockets(new Server(http, { cors }), session);
http.listen(process.env.SERVER_PORT, () => console.log("HTTP server on port %s", http.address().port));
