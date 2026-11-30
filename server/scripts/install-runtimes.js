// Installs the Piston packages in src/features/exercises/runtimes.js that PISTON_URL lacks.
// Idempotent: installed ones are skipped. Exits nonzero if any install fails.
import "dotenv/config";
import { RUNTIMES } from "../src/features/exercises/runtimes.js";

const base = process.env.PISTON_URL;
if (!base) {
  console.error("PISTON_URL is not set (e.g. PISTON_URL=http://localhost:2000).");
  process.exit(1);
}
const api = async (path, init) => {
  const res = await fetch(new URL(`/api/v2/${path}`, base), init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.message ?? res.statusText}`);
  return body;
};

const runtimes = await api("runtimes").catch((err) => {
  console.error(`Cannot list Piston runtimes at ${base}: ${err.message}`);
  process.exit(1);
});
let failed = 0;
for (const { package: language, version } of Object.values(RUNTIMES)) {
  const name = `${language} ${version}`;
  if (runtimes.some((rt) => rt.version === version && [rt.language, rt.runtime, ...rt.aliases].includes(language))) {
    console.log(`${name}: already installed`);
    continue;
  }
  console.log(`${name}: installing...`);
  try {
    const body = JSON.stringify({ language, version });
    await api("packages", { method: "POST", headers: { "Content-Type": "application/json" }, body });
    console.log(`${name}: installed`);
  } catch (err) {
    console.error(`${name}: failed (${err.message})`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
