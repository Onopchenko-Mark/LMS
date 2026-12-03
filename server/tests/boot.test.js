// Boot (app.js and index.js are split): src/app.js has no import side effects, src/index.js boots and
// fails fast, and an order-dependent suite reruns cleanly, even after a killed run.
// Child processes use their own database so they never touch this run's data.
import "mocha";
import { expect } from "chai";
import { spawn } from "child_process";

const uri = new URL(process.env.MONGO_URI_TEST);
uri.pathname += "_boot";
const env = { ...process.env, MONGO_URI_TEST: uri.href, SERVER_PORT: "0", LOG_LEVEL: "info" }; // logs are silent in tests by default

// Runs `node ...args` in server/; `until(out, child)` may stop it early.
function node(args, { extraEnv, until } = {}) {
  const child = spawn(process.execPath, args, { cwd: new URL("..", import.meta.url), env: { ...env, ...extraEnv } });
  let out = "";
  const onData = (d) => {
    out += d;
    until?.(out, child);
  };
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);
  return new Promise((resolve) => child.on("close", (code, signal) => resolve({ code, signal, out })));
}
const courses = (until) => node(["node_modules/mocha/bin/mocha.js", "tests/courses.test.js"], { until });

describe("boot split", function () {
  this.timeout(60000);

  it("importing src/app.js and calling createApp opens no DB connection or port", async () => {
    const script = "const { createApp } = await import('./src/app.js'); createApp({ session: (q, s, n) => n() });";
    const { code, out } = await node(["--input-type=module", "-e", script]);
    expect(code, out).to.equal(0); // an open socket or listener would keep the process alive
  });

  it("src/index.js connects, listens and serves /api/session", async () => {
    let status;
    const { out } = await node(["src/index.js"], {
      until: (text, child) => {
        const port = text.match(/HTTP server on port (\d+)/)?.[1];
        if (port && !status) fetch(`http://localhost:${port}/api/session`).then((r) => (status = r.status)).finally(() => child.kill());
      },
    });
    expect(out).to.include("MongoDB connected");
    expect(status, out).to.be.below(500);
  });

  it("src/index.js exits with a clear message when a variable is missing", async () => {
    const { code, out } = await node(["src/index.js"], { extraEnv: { SESSION_SECRET: "" } });
    expect([code, out.includes("SESSION_SECRET")]).to.deep.equal([1, true]);
  });

  it("the courses suite passes after a killed run, and twice in a row", async () => {
    const killed = await courses((text, child) => text.includes("PUT updates only course fields") && child.kill("SIGKILL"));
    expect(killed.signal, "control: the first run was killed mid-way").to.equal("SIGKILL");
    for (let i = 0; i < 2; i++) {
      const { code, out } = await courses();
      expect(code, out.slice(-2000)).to.equal(0);
    }
  });
});
