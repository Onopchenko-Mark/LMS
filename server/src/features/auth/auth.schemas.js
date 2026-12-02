import { z } from "zod";
import { email } from "../../lib/schemas.js";

// The client toasts these messages and the auth tests assert them.
const missingOr = (message) => (iss) => (iss.input === undefined ? "Missing required fields" : message);
const required = { error: missingOr() };
const CREDENTIALS = "Invalid credentials";
const CODE = "Language and code are required.";
// Profile forms send "" for an unchanged field.
const blank = (schema) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const username = z.string(required).trim().min(1, "Username is required").max(50);
// bcrypt hashes only the first 72 bytes of the UTF-8 encoding, so the cap is in bytes, not characters.
const password = z
  .string(required)
  .min(8, "Password must be at least 8 characters")
  .refine((s) => Buffer.byteLength(s, "utf8") <= 72, "Password must be at most 72 bytes");
const newEmail = email(missingOr("Invalid email format."));

export const signupBody = z.object({ username, email: newEmail, password });
// Non-strings such as {$ne: null} are a 400 before any query.
export const signinBody = z.object({ email: email(CREDENTIALS), password: z.string(CREDENTIALS).min(1, CREDENTIALS) });
export const profileBody = z.object({
  name: blank(username),
  email: blank(newEmail),
  // Whitespace only is unchanged too: the model requires a non-empty about.
  about: blank(z.string().trim().max(1000).transform((v) => v || undefined)),
  password: blank(password),
  currentPassword: blank(z.string()),
});
export const saveCodeBody = z.object({ language: z.string(CODE).min(1, CODE), code: z.string(CODE) });
