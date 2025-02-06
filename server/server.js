import "dotenv/config";
import { connectToDatabase } from "./db/dbConfig.js";
import express from "express";
import session from 'express-session';
import cors from 'cors';
import { createServer } from "http";
// load environment variables from .env file
const PORT = process.env.SERVER_PORT;
const SECRET = process.env.SESSION_SECRET_KEY;
const FRONTEND_URL = process.env.FRONTEND_URL;
//config
const app = express();
app.use(
  session({
    secret: SECRET,
    resave: false,
    saveUninitialized: true,
  })
);
//cors
const corsConfig = {
  origin: FRONTEND_URL,
  credentials: true
};
app.use(cors(corsConfig));
app.use(express.json());
// routes
//app.use('/api/users', usersRouter);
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
