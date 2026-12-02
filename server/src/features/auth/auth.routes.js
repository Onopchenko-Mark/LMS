import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import { HttpError } from "../../lib/http-error.js";
import { rateLimit } from "../../lib/rateLimit.js";
import * as auth from "./auth.controller.js";
import { googleEnabled } from "./google.service.js";
import { signupBody, signinBody, profileBody, saveCodeBody } from "./auth.schemas.js";

const router = Router();
const signedIn = requireAuth();
const picture = upload({ maxSize: 2 * 1024 * 1024 }).single("profilePicture");

const WINDOW = 15 * 60 * 1000;
const SIGNIN_MSG = "Too many sign-in attempts, try again later";
// Per address: bounds bcrypt work and how many email keys one client can create.
const signinPerIp = rateLimit({ limit: 100, windowMs: WINDOW, key: (req) => req.ip, message: SIGNIN_MSG });
// Per address and account, failures only: stops guessing one password without locking the account for
// everyone (shared demo accounts sign in from many addresses). After validate, so the email is normalized.
const signinPerAccount = rateLimit({
  limit: 10, windowMs: WINDOW, skipSuccessful: true, message: SIGNIN_MSG,
  key: (req) => `${req.ip} ${req.body.email.slice(0, 254)}`,
});
const signupPerIp = rateLimit({ limit: 20, windowMs: WINDOW, key: (req) => req.ip, message: "Too many sign-ups, try again later" });
// Sign-out takes JSON only: an HTML form (any site) cannot send it, and a cross-origin
// fetch with it needs a CORS preflight, which only FRONTEND_URL passes.
const jsonOnly = (req, res, next) =>
  next(req.is("application/json") ? undefined : new HttpError(415, "Content-Type must be application/json"));

// The limiters on the address come first, so a blocked client never reaches validation or bcrypt.
router.post("/signup", signupPerIp, validate({ body: signupBody }), auth.signup);
router.post("/signin", signinPerIp, validate({ body: signinBody }), signinPerAccount, auth.signin);
router.post("/signout", jsonOnly, auth.signout);
router.get("/session", auth.getSession);
router.get("/auth/status", auth.getStatus);
router.get("/auth/providers", auth.providers);
// Without Google credentials both routes fall through to the 404 handler.
const googleOnly = (req, res, next) => next(googleEnabled() ? undefined : "route");
router.get("/auth/google", googleOnly, auth.googleStart);
router.get("/auth/google/callback", googleOnly, auth.googleCallback);
// Auth before multer: an anonymous upload is refused before it is read.
router.patch("/users/me", signedIn, picture, validate({ body: profileBody }), auth.updateMe);
router.post("/save-code", signedIn, validate({ body: saveCodeBody }), auth.saveCode);
router.get("/saved-code", signedIn, auth.getSavedCode);

export default router;
