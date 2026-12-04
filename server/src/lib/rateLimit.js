import { HttpError } from "./http-error.js";

const resets = new Set();
// Tests call this between cases; the limiters are module singletons shared by every app instance.
export const resetRateLimits = () => resets.forEach((reset) => reset());
// Lets another limiter (the per-app API cap) clear with these.
export const onResetRateLimits = (reset) => resets.add(reset);

// Fixed-window limiter keyed per request (e.g. by user or IP), kept in this process's memory.
// skipSuccessful: true gives back the count of responses below 400 (counts failures only).
export function rateLimit({ limit, windowMs, key, message, skipSuccessful = false }) {
  const windows = new Map();
  resets.add(() => windows.clear());
  let nextSweep = 0;
  return (req, res, next) => {
    const now = Date.now();
    // Sweep at most once per window so attacker-chosen keys cannot make every request O(n).
    if (now >= nextSweep) {
      for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
      nextSweep = now + windowMs;
    }
    const k = key(req);
    let w = windows.get(k);
    if (!w || w.resetAt <= now) windows.set(k, (w = { count: 0, resetAt: now + windowMs }));
    if (++w.count > limit) {
      res.set("Retry-After", String(Math.ceil((w.resetAt - now) / 1000)));
      throw new HttpError(429, message);
    }
    if (skipSuccessful) res.on("finish", () => res.statusCode < 400 && w.count--);
    next();
  };
}
