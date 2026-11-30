import { z } from "zod";
import { objectId } from "../../lib/schemas.js";

const MISSING = "Missing module title";
const title = z.string(MISSING).trim().min(1, MISSING);

export const createBody = z.object({ title, description: z.string().trim().default("") });
// Only the keys sent are changed; description may be "" to clear it (no `x || old`).
export const updateBody = z.object({ title, description: z.string().trim() }).partial();
// The new order: every module of the course, each once.
export const orderBody = z.object({ moduleIds: z.array(objectId) });
