import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import * as auth from "./auth.controller.js";
import { signupBody, signinBody, profileBody, saveCodeBody } from "./auth.schemas.js";

const router = Router();
const signedIn = requireAuth();
const picture = upload({ maxSize: 2 * 1024 * 1024 }).single("profilePicture");

router.post("/signup", validate({ body: signupBody }), auth.signup);
router.post("/signin", validate({ body: signinBody }), auth.signin);
router.get("/signout", auth.signout);
router.get("/session", auth.getSession);
router.get("/auth/status", auth.getStatus);
// Auth before multer: an anonymous upload is refused before it is read (DEFECTS auth/medium).
router.patch("/users/me", signedIn, picture, validate({ body: profileBody }), auth.updateMe);
router.post("/save-code", signedIn, validate({ body: saveCodeBody }), auth.saveCode);
router.get("/saved-code", signedIn, auth.getSavedCode);

export default router;
