import { z } from "zod";

const MISSING = "Missing module title";
const title = z.string(MISSING).trim().min(1, MISSING);

export const createBody = z.object({ title, description: z.string().trim().default("") });
// Only the keys sent are changed; description may be "" to clear it (no `x || old`, RC7).
export const updateBody = z.object({ title, description: z.string().trim() }).partial();
