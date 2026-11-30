import { z } from "zod";
import { email } from "../../lib/schemas.js";

// The client toasts these messages and test.js asserts them.
const missingOr = (message) => (iss) => (iss.input === undefined ? "Missing required fields" : message);
const required = { error: missingOr() };
const CREDENTIALS = "Invalid credentials";
const CODE = "Language and code are required.";
// Profile forms send "" for an unchanged field.
const blank = (schema) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const username = z.string(required).trim().min(1, "Username is required").max(50);
// 5 is the legacy test.js minimum ("user1"); raise it when test.js is split (step 13).
const password = z.string(required).min(5, "Password must be at least 5 characters").max(72);
const newEmail = email(missingOr("Invalid email format."));

export const signupBody = z.object({ username, email: newEmail, password });
// Non-strings such as {$ne: null} are a 400 before any query (RC6).
export const signinBody = z.object({ email: email(CREDENTIALS), password: z.string(CREDENTIALS).min(1, CREDENTIALS) });
export const profileBody = z.object({
  name: blank(username),
  email: blank(newEmail),
  about: blank(z.string().trim().max(1000)),
  password: blank(password),
  currentPassword: blank(z.string()),
});
export const saveCodeBody = z.object({ language: z.string(CODE).min(1, CODE), code: z.string(CODE) });
