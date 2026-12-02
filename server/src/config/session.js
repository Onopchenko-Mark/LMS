import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";

export const SESSION_COOKIE = "lms.sid";
const DAY = 60 * 60 * 24;

// Sessions live in the app's own database, on the mongoose client (one pool).
export const createSessionMiddleware = (client) =>
  session({
    name: SESSION_COOKIE,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ client, ttl: DAY, touchAfter: 60 * 60 }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: DAY * 1000,
    },
  });

// New session id on every sign-in/sign-up (no session fixation); stores only {_id, username}.
export async function createSession(req, user) {
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.user = { _id: user._id.toString(), username: user.username };
}

// Signs the user out everywhere else. connect-mongo stores each session as a JSON string,
// and a user's ObjectId appears in it only as session.user._id. Callers also drop those
// sessions' open sockets (signOutElsewhere in the auth controller).
export const destroyOtherSessions = (req) =>
  mongoose.connection.collection("sessions").deleteMany({
    _id: { $ne: req.sessionID },
    session: { $regex: `"_id":"${req.session.user._id}"` },
  });
