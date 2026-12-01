import bcrypt from "bcrypt";
import { randomBytes, randomUUID } from "crypto";
import { readFile, unlink, writeFile } from "fs/promises";
import { fileTypeFromBuffer } from "file-type";
import { UserModel } from "../../../models/userSchema.js";
import { HttpError } from "../../lib/http-error.js";
import { logger } from "../../lib/logger.js";
import { createSession, destroyOtherSessions, SESSION_COOKIE } from "../../config/session.js";
import { disconnectSession } from "../documents/documents.socket.js";
import { google, googleEnabled, googleUser } from "./google.service.js";

const PROFILES = new URL("../../../images/profiles/", import.meta.url);
const DEFAULT_PICTURE = "defaultAvatar.png";
const IMAGES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
// Compared against when no user (or a Google-only user) matches, so a miss takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 10);

// One rule for signup and profile update; the caller's own record never conflicts.
async function assertFree({ username, email }, self) {
  const taken = [username && { username }, email && { email }].filter(Boolean);
  if (taken.length && (await UserModel.exists({ $or: taken, ...(self && { _id: { $ne: self } }) })))
    throw new HttpError(409, "User with that email/username already exists");
}

// Stores an uploaded profile picture under a new name after checking its bytes are an image.
async function savePicture(file) {
  const type = await fileTypeFromBuffer(file.buffer);
  if (!IMAGES.includes(type?.mime)) throw new HttpError(400, "Profile picture must be a PNG, JPEG, GIF or WebP image");
  const name = `${randomUUID()}.${type.ext}`;
  await writeFile(new URL(name, PROFILES), file.buffer);
  return name;
}

export async function signup(req, res) {
  const { username, email, password } = req.body;
  await assertFree({ username, email });
  const user = await UserModel.create({ username, email, hash: await bcrypt.hash(password, 10) });
  await createSession(req, user);
  res.status(201).json({ username });
}

export async function signin(req, res) {
  const { email, password } = req.body;
  const user = await UserModel.findOne({ email }).select("+hash");
  const matches = await bcrypt.compare(password, user?.hash ?? DUMMY_HASH);
  if (!user?.hash || !matches) throw new HttpError(401, "Invalid credentials");
  await createSession(req, user);
  res.json({ username: user.username, email: user.email });
}

export function signout(req, res, next) {
  disconnectSession(req.sessionID);
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(SESSION_COOKIE).json({ message: "Successfully signed out." });
  });
}

export const getStatus = (req, res) => res.json({ authenticated: Boolean(req.session.user) });

// The profile picture is inlined as a data URL (the client renders it directly). Its type is read
// from the stored bytes, so older pictures get the right one whatever their file name.
export async function getSession(req, res) {
  const user = req.session.user && (await UserModel.findById(req.session.user._id).select("+hash"));
  if (!user) return res.status(401).json({ message: "Not signed in" });
  const picture = await readFile(new URL(user.profilePicture, PROFILES)).catch(() => null);
  const { _id, username, email, about } = user;
  const mime = picture && (await fileTypeFromBuffer(picture))?.mime;
  const profilePicture = picture && `data:${IMAGES.includes(mime) ? mime : "image/jpeg"};base64,${picture.toString("base64")}`;
  res.json({ user: { _id, username, email, about, profilePicture, hasPassword: Boolean(user.hash) } });
}

export async function updateMe(req, res) {
  const { name, email, about, password, currentPassword } = req.body;
  const user = await UserModel.findById(req.user._id).select("+hash");
  if (!user) throw new HttpError(404, "User not found.");
  // Demo accounts are shared: nobody may lock the others out of them.
  if (user.demo && [name, email, password].some((v) => v !== undefined))
    throw new HttpError(403, "Demo accounts cannot change their username, email or password.");
  await assertFree({ username: name, email }, user._id);
  // A Google-only user sets a first password without one; after that the current one is required.
  if (password && user.hash && !(await bcrypt.compare(currentPassword ?? "", user.hash)))
    throw new HttpError(403, "Current password is incorrect");

  const changes = Object.entries({ username: name, email, about }).filter(([, v]) => v !== undefined);
  const oldPicture = user.profilePicture;
  user.set(Object.fromEntries(changes));
  if (password) user.hash = await bcrypt.hash(password, 10);
  if (req.file) user.profilePicture = await savePicture(req.file);
  await user.save();

  if (req.file && oldPicture !== DEFAULT_PICTURE) await unlink(new URL(oldPicture, PROFILES)).catch(() => {});
  req.session.user.username = user.username; // new announcements and sockets use the session name
  if (password) await destroyOtherSessions(req);
  res.json({ message: "Profile updated successfully!" });
}

export const providers = (req, res) => res.json({ google: googleEnabled() });

// A random state (CSRF) and nonce (ID token replay) live in the session until the callback.
export function googleStart(req, res) {
  const [state, nonce] = [randomBytes(16).toString("hex"), randomBytes(16).toString("hex")];
  req.session.google = { state, nonce };
  res.redirect(google.authUrl(state, nonce));
}

// Every failure lands on the login page with a generic flag; details never reach the browser.
// Expected rejections (state, nonce, unverified email) are silent; anything else is logged.
export async function googleCallback(req, res) {
  const fail = () => res.redirect(`${process.env.FRONTEND_URL}/login?error=google`);
  const expected = req.session.google;
  delete req.session.google;
  const { code, state } = req.query;
  if (!expected || state !== expected.state || typeof code !== "string") return fail();
  try {
    const payload = await google.verifyCode(code);
    if (payload.nonce !== expected.nonce || payload.email_verified !== true) return fail();
    const { user, linked } = await googleUser(payload);
    await createSession(req, user);
    // Signup never verifies emails: whoever registered this address first loses their sessions.
    if (linked) await destroyOtherSessions(req);
    res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
  } catch (err) {
    logger.error(err);
    fail();
  }
}

export async function saveCode(req, res) {
  const { language, code } = req.body;
  const user = await UserModel.findByIdAndUpdate(req.user._id, { savedCode: code, savedLanguage: language });
  if (!user) throw new HttpError(404, "User not found.");
  res.json({ message: `Code for ${language} saved successfully` });
}

export async function getSavedCode(req, res) {
  const user = await UserModel.findById(req.user._id).select("+savedCode");
  if (!user) throw new HttpError(404, "User not found.");
  res.json({ savedCode: user.savedCode, savedLanguage: user.savedLanguage });
}
