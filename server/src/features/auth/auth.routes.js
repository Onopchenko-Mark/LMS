import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import * as auth from "./auth.controller.js";
import { googleEnabled } from "./google.service.js";
import { signupBody, signinBody, profileBody, saveCodeBody } from "./auth.schemas.js";

const router = Router();
const signedIn = requireAuth();
const picture = upload({ maxSize: 2 * 1024 * 1024 }).single("profilePicture");

router.post("/signup", validate({ body: signupBody }), auth.signup);
router.post("/signin", validate({ body: signinBody }), auth.signin);
router.get("/signout", auth.signout);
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
