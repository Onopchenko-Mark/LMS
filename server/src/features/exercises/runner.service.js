import { HttpError } from "../../lib/http-error.js";
import { logger } from "../../lib/logger.js";
import { RUNTIMES } from "./runtimes.js";

const MAX_OUTPUT = 16 * 1024;
const LIMITS = { compile_timeout: 10000, run_timeout: 3000, compile_memory_limit: 256e6, run_memory_limit: 256e6 };
const truncate = (s) => (s.length > MAX_OUTPUT ? `${s.slice(0, MAX_OUTPUT)}\n[output truncated]` : s);

// What a run executes: the edited file joined with the stored other one, starter code first.
export const buildProgram = ({ starterCode, testingCode }, file, code) =>
  file === "starterCode" ? `${code}\n\n${testingCode}` : `${starterCode}\n\n${code}`;

// Runs `source` on Piston at PISTON_URL. The result is the stage that decided the outcome: a
// failed compile, else the run. Piston's message (e.g. a time limit) follows the output.
export async function runProgram(language, source) {
  if (!process.env.PISTON_URL) throw new HttpError(503, "Code runner is not configured");
  try {
    const res = await fetch(new URL("/api/v2/execute", process.env.PISTON_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, version: RUNTIMES[language].version, files: [{ content: source }], ...LIMITS }),
      signal: AbortSignal.timeout(30000),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`Piston answered ${res.status}: ${body.message}`);
    const stage = body.compile && body.compile.code !== 0 ? "compile" : "run";
    const { output, code, signal, message } = body[stage];
    const text = message ? `${output}\n${message}`.trimStart() : output;
    return { stage, ok: code === 0 && !signal, output: truncate(text), exitCode: code, signal };
  } catch (err) {
    logger.error({ err }, "Code runner request failed");
    // A timed-out request is dropped here, but Piston still runs the job
    throw Object.assign(new HttpError(503, "Code runner unavailable"), { abandoned: err.name === "TimeoutError" });
  }
}

// In-flight runs to Piston, kept in this process's memory like rateLimit.js: at most 4 in total
// (2x PISTON_MAX_CONCURRENT_JOBS in compose.prod.yaml, so the last one admitted still finishes
// before the 30 s abort), 1 per user and 2 per address. More are refused at once.
const MAX_IN_FLIGHT = 4;
const MAX_PER_IP = 2;
// Piston keeps running a job whose request timed out, so its slot is held this much longer.
const HOLD_AFTER_ABORT = LIMITS.compile_timeout + LIMITS.run_timeout;
let total = 0;
const users = new Set();
const ips = new Map();

function admit(user, ip) {
  if (users.has(user)) throw new HttpError(429, "Your previous run is still in progress");
  if ((ips.get(ip) ?? 0) >= MAX_PER_IP)
    throw new HttpError(429, "Too many runs from your network at once, try again in a few seconds");
  if (total >= MAX_IN_FLIGHT) throw new HttpError(503, "Code runner is busy, try again in a few seconds");
  total++;
  users.add(user);
  ips.set(ip, (ips.get(ip) ?? 0) + 1);
  return () => {
    total--;
    users.delete(user);
    const n = ips.get(ip) - 1;
    if (n) ips.set(ip, n);
    else ips.delete(ip);
  };
}

// Runs fn (a Piston request) in a slot for `user` (a string id) from `ip`, or refuses at once.
export async function withRunSlot(user, ip, fn) {
  const release = admit(user, ip);
  let hold = 0;
  try {
    return await fn();
  } catch (err) {
    if (err.abandoned) hold = HOLD_AFTER_ABORT;
    throw err;
  } finally {
    if (hold) setTimeout(release, hold).unref();
    else release();
  }
}
