import { z } from "zod";

const MISSING = "Missing title and content for announcement";
const title = z.string(MISSING).trim().min(1, MISSING);

export const createBody = z.object({ title, content: z.string(MISSING).min(1, MISSING) });
// Only the keys sent are changed; content may be "" to clear it (no `x || old`, RC7).
export const updateBody = z.object({ title, content: z.string() }).partial();
