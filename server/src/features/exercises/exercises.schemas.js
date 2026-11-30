import { z } from "zod";
import { objectId } from "../../lib/schemas.js";

const MISSING = "Missing required fields";
const code = z.string().trim().min(1, "Code cannot be empty");

export const createBody = z.object({
  title: z.string(MISSING).trim().min(1, MISSING),
  language: z.enum(["python", "javascript", "java"], "Invalid language"),
  description: z.string().trim().default(""),
  moduleId: objectId.optional(),
});
// Only the keys sent are changed; description may be "" to clear it (no `x || old`).
export const updateBody = z.object({ description: z.string().trim(), starterCode: code, testingCode: code }).partial();
export const runBody = z.object({
  code: z.string("Code cannot be empty").min(1, "Code cannot be empty").max(64 * 1024, "Code is too long"),
  file: z.enum(["starterCode", "testingCode"], "Invalid file").default("starterCode"),
});
