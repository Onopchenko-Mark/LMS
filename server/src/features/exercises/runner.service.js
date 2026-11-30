import { HttpError } from "../../lib/http-error.js";
import { logger } from "../../lib/logger.js";
import { RUNTIMES } from "./runtimes.js";

const MAX_OUTPUT = 16 * 1024;
const LIMITS = { compile_timeout: 10000, run_timeout: 3000, compile_memory_limit: 512e6, run_memory_limit: 512e6 };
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
    throw new HttpError(503, "Code runner unavailable");
  }
}
