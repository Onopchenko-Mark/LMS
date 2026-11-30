import { HttpError } from "./http-error.js";

// Fixed-window limiter keyed per request (e.g. by user), kept in this process's memory.
export function rateLimit({ limit, windowMs, key, message }) {
  const windows = new Map();
  return (req, res, next) => {
    const now = Date.now();
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
    const k = key(req);
    const w = windows.get(k) ?? { count: 0, resetAt: now + windowMs };
    windows.set(k, w);
    if (++w.count > limit) throw new HttpError(429, message);
    next();
  };
}
