// Code runner: POST .../exercises/:exerciseId/run sends the program to Piston
// (a local stub here) with the hidden tests added server-side, maps its answer to a small
// result (only the verdict for students), answers 503 when Piston is missing, failing or busy
// and 429 past 10 runs a minute, 200 a day or one run in flight per user. Only demo accounts,
// Google accounts and accounts at least a day old may run code (403 for newer ones).
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { server } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { UserModel } from "../models/userSchema.js";
import { RUN_MIN_ACCOUNT_AGE_MS } from "../src/features/exercises/exercises.controller.js";
import { RUNS_PER_DAY } from "../src/features/exercises/exercises.routes.js";
import { withRunSlot } from "../src/features/exercises/runner.service.js";

const users = {};
const signedUpAgo = (who, ms) => UserModel.updateOne({ username: `run_${who}` }, { register_date: new Date(Date.now() - ms) });
let path, sent, reply, calls;
const piston = createServer(async (req, res) => {
  let data = "";
  for await (const chunk of req) data += chunk;
  sent = { url: req.url, ...JSON.parse(data) };
  calls++;
  const [status, body] = await reply();
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}).listen(0, "127.0.0.1");
await once(piston, "listening");
const PISTON_URL = `http://127.0.0.1:${piston.address().port}`;
const answer = (body, status = 200) => (reply = () => [status, body]);
// Holds Piston's answers until the returned function is called, so runs stay in flight.
const park = () => {
  let open;
  const gate = new Promise((r) => (open = r));
  reply = async () => {
    await gate;
    return [200, { run: { output: "ok\n", code: 0, signal: null } }];
  };
  return open;
};
const calledTimes = async (n) => {
  while (calls < n) await new Promise((r) => setTimeout(r, 5));
};
const run = async (who, body, status = 200) => {
  sent = undefined;
  const res = await (who ? users[who].post(path) : request.agent(server).post(path)).send(body);
  expect(res.status, res.text).to.equal(status);
  return res.body;
};

describe("exercise runs", () => {
  before(async () => {
    const fresh = ["newbie", "demo", "googler", "daily"];
    for (const who of ["instructor", "ta", "student", "outsider", "spammer", "pupil", "p1", "p2", "p3", ...fresh]) {
      users[who] = request.agent(server);
      await users[who].post("/api/signup").send({ username: `run_${who}`, email: `run_${who}@test.com`, password: "pw123456" });
      if (!fresh.includes(who)) await signedUpAgo(who, RUN_MIN_ACCOUNT_AGE_MS);
    }
    const course = (await users.instructor.post("/api/courses").send({ title: "run_course", visibility: "Public", status: "Published" })).body;
    for (const who of ["student", "spammer", "pupil", "p1", "p2", "p3", "newbie", "demo", "googler", "daily"]) expect((await users[who].post(`/api/courses/${course._id}/join`)).status).to.equal(200);
    const ta = (await users.ta.get("/api/session")).body.user._id;
    await CourseModel.updateOne({ _id: course._id }, { tas: [ta] });
    const exercise = await ExerciseModel.create({ title: "run_ex", course: course._id, language: "python", starterCode: "# starter", testingCode: "# tests" });
    path = `/api/courses/${course._id}/exercises/${exercise._id}/run`;
    process.env.PISTON_URL = PISTON_URL;
  });
  beforeEach(() => {
    calls = 0;
    answer({ run: { output: "ok\n", code: 0, signal: null } });
  });
  after(() => {
    delete process.env.PISTON_URL;
    piston.close();
  });

  it("anonymous -> 401, non-member -> 403, and Piston is not called", async () => {
    await run(null, { code: "x" }, 401);
    await run("outsider", { code: "x" }, 403);
    expect(sent).to.equal(undefined);
  });

  it("a student's code runs with the hidden tests appended", async () => {
    expect(await run("student", { code: "print(1)" })).to.deep.equal({ stage: "run", ok: true, output: "All tests passed.", exitCode: null, signal: null });
    expect(sent).to.deep.include({ url: "/api/v2/execute", language: "python", version: "3.12.0", run_timeout: 3000, compile_timeout: 10000 });
    expect(sent.files).to.deep.equal([{ content: "print(1)\n\n# tests" }]);
  });

  it("a student never gets the program's output back (the tests stay hidden)", async () => {
    const echo = (code) => (reply = () => [200, { run: { output: sent.files[0].content, code, signal: null } }]);
    echo(0);
    const passed = await run("student", { code: "print(open(__file__).read())" });
    expect(passed.output).to.equal("All tests passed.");
    echo(3);
    expect(await run("student", { code: "print(open(__file__).read())" })).to.deep.equal({
      stage: "run", ok: false, output: "Your code did not pass the tests.", exitCode: null, signal: null,
    });
  });

  it("a student gets a verdict for limits and compile errors", async () => {
    answer({ run: { output: "secret", code: null, signal: "SIGKILL", message: "Time limit exceeded" } });
    expect(await run("pupil", { code: "x" })).to.deep.equal({
      stage: "run", ok: false, output: "Your code was stopped: it ran too long or used too much memory.", exitCode: null, signal: null,
    });
    answer({ compile: { code: 1, output: "# tests" }, run: undefined });
    expect(await run("pupil", { code: "x" })).to.deep.equal({ stage: "compile", ok: false, output: "Your code did not compile.", exitCode: null, signal: null });
  });

  it("staff still get the full output", async () => {
    reply = () => [200, { run: { output: sent.files[0].content, code: 2, signal: null } }];
    for (const who of ["instructor", "ta"]) {
      expect(await run(who, { code: "a" })).to.deep.include({ output: "a\n\n# tests", exitCode: 2 });
      expect(await run(who, { code: "b", file: "testingCode" })).to.deep.include({ output: "# starter\n\nb", exitCode: 2 });
    }
  });

  it("a student cannot run the testing code; staff run it after the stored starter code", async () => {
    expect((await run("student", { code: "x", file: "testingCode" }, 403)).message).to.equal("Only staff can run the testing code");
    expect(sent).to.equal(undefined);
    await run("ta", { code: "# new tests", file: "testingCode" });
    expect(sent.files).to.deep.equal([{ content: "# starter\n\n# new tests" }]);
  });

  it("rejects empty or oversized code and unknown files", async () => {
    for (const body of [{}, { code: "" }, { code: "x".repeat(64 * 1024 + 1) }, { code: "x", file: "description" }])
      await run("instructor", body, 400);
    expect(sent).to.equal(undefined);
  });

  it("maps compile errors, runtime errors and limits; long output is truncated", async () => {
    const fail = (code, output, signal = null) => ({ code, output, signal });
    const cases = [
      [{ compile: fail(1, "error: ';' expected"), run: undefined }, { stage: "compile", ok: false, output: "error: ';' expected", exitCode: 1 }],
      [{ compile: fail(0, ""), run: fail(1, "Traceback") }, { stage: "run", ok: false, output: "Traceback", exitCode: 1 }],
      [{ run: { ...fail(null, "", "SIGKILL"), message: "Time limit exceeded" } }, { ok: false, output: "Time limit exceeded", signal: "SIGKILL" }],
    ];
    for (const [body, expected] of cases) {
      answer(body);
      expect(await run("instructor", { code: "x" })).to.deep.include(expected);
    }
    answer({ run: fail(0, "x".repeat(20000)) });
    expect((await run("instructor", { code: "x" })).output).to.equal(`${"x".repeat(16 * 1024)}\n[output truncated]`);
  });

  it("503 when Piston errors, is down or is not configured, without leaking its URL", async () => {
    answer({ message: "python-3.12.0 runtime is unknown" }, 400);
    const failed = await run("ta", { code: "x" }, 503);
    process.env.PISTON_URL = "http://127.0.0.1:1";
    const down = await run("ta", { code: "x" }, 503);
    delete process.env.PISTON_URL;
    const unset = await run("ta", { code: "x" }, 503);
    process.env.PISTON_URL = PISTON_URL;
    expect([failed, down, unset].map((b) => JSON.stringify(b))).to.deep.equal([
      '{"message":"Code runner unavailable"}',
      '{"message":"Code runner unavailable"}',
      '{"message":"Code runner is not configured"}',
    ]);
  });

  it("allows 10 runs a minute per user", async () => {
    for (let i = 0; i < 10; i++) await run("spammer", { code: "x" });
    expect((await run("spammer", { code: "x" }, 429)).message).to.equal("Too many runs, try again in a minute");
    await run("student", { code: "x" });
  });

  it("a new email account cannot run code until it is a day old, and refusals use no run quota", async () => {
    await signedUpAgo("newbie", RUN_MIN_ACCOUNT_AGE_MS - 5 * 3600000 + 60000);
    const keys = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];
    const saved = keys.map((key) => process.env[key]);
    const refusal = async (google) => {
      for (const key of keys) process.env[key] = google ? "x" : "";
      return (await run("newbie", { code: "x" }, 403)).message;
    };
    try {
      const wait = "New accounts can run code 24 hours after sign-up: try again in about 5 hours.";
      expect([await refusal(false), await refusal(true)]).to.deep.equal([wait, `${wait} Continue with Google to run code now.`]);
    } finally {
      keys.forEach((key, i) => (saved[i] === undefined ? delete process.env[key] : (process.env[key] = saved[i])));
    }
    // The gate comes before the run limits: past 10 refusals in this minute, a run still goes through.
    for (let i = 0; i < 9; i++) await run("newbie", { code: "x" }, 403);
    expect(calls).to.equal(0);
    await signedUpAgo("newbie", RUN_MIN_ACCOUNT_AGE_MS);
    await run("newbie", { code: "x" });
  });

  it("demo and Google accounts can run code straight after sign-up", async () => {
    for (const who of ["demo", "googler"]) await run(who, { code: "x" }, 403);
    await UserModel.updateOne({ username: "run_demo" }, { demo: true });
    await UserModel.updateOne({ username: "run_googler" }, { googleId: "g-run" }); // set only after a verified Google sign-in
    for (const who of ["demo", "googler"]) await run(who, { code: "x" });
  });

  it(`allows ${RUNS_PER_DAY} runs a day per user`, async function () {
    this.timeout(120000);
    // Each run a minute later, so only the daily limit can refuse one.
    const realNow = Date.now;
    let offset = 0;
    Date.now = () => realNow() + offset;
    try {
      await signedUpAgo("daily", RUN_MIN_ACCOUNT_AGE_MS);
      for (let i = 0; i < RUNS_PER_DAY; i++, offset += 61000) await run("daily", { code: "x" });
      expect((await run("daily", { code: "x" }, 429)).message).to.equal(`You have used your ${RUNS_PER_DAY} runs for today, try again tomorrow`);
      await run("student", { code: "x" });
    } finally {
      Date.now = realNow;
    }
  });

  // All test requests come from 127.0.0.1, so these exercise the per-user and per-address caps.
  it("one run in flight per user", async () => {
    const open = park();
    const first = run("p1", { code: "x" });
    await calledTimes(1);
    expect((await run("p1", { code: "x" }, 429)).message).to.equal("Your previous run is still in progress");
    expect(calls).to.equal(1);
    open();
    await first;
    await run("p1", { code: "x" });
  });

  it("two runs in flight per address", async () => {
    const open = park();
    const pending = [run("p1", { code: "x" }), run("p2", { code: "x" })];
    await calledTimes(2);
    expect((await run("p3", { code: "x" }, 429)).message).to.equal("Too many runs from your network at once, try again in a few seconds");
    expect(calls).to.equal(2);
    open();
    await Promise.all(pending);
    await run("p3", { code: "x" });
  });

  it("slots are released after failures", async () => {
    answer({ message: "x" }, 400);
    await run("p1", { code: "x" }, 503);
    process.env.PISTON_URL = "http://127.0.0.1:1";
    await run("p1", { code: "x" }, 503);
    process.env.PISTON_URL = PISTON_URL;
    answer({ run: { output: "ok\n", code: 0, signal: null } });
    await run("p1", { code: "x" });
    const open = park();
    const pending = [run("p1", { code: "x" }), run("p2", { code: "x" })];
    await calledTimes(2);
    open();
    await Promise.all(pending);
  });

  it("at most 4 runs in flight in total", async () => {
    let finish;
    const gate = new Promise((r) => (finish = r));
    const ips = ["203.0.113.1", "203.0.113.1", "203.0.113.2", "203.0.113.2"];
    const pending = ips.map((ip, i) => withRunSlot(`g${i + 1}`, ip, () => gate));
    let called = false;
    const err = await withRunSlot("g5", "203.0.113.3", () => (called = true)).catch((e) => e);
    expect([err.status, err.message, called]).to.deep.equal([503, "Code runner is busy, try again in a few seconds", false]);
    finish();
    await Promise.all(pending);
    expect(await withRunSlot("g5", "203.0.113.3", async () => "ran")).to.equal("ran");
  });

  // Last: the held slot is freed by an unref'd timer after 13 s, and nothing later runs code.
  it("a timed-out run keeps its slot; other failures release it at once", async () => {
    const fail = (abandoned) => () => Promise.reject(Object.assign(new Error("t"), { abandoned }));
    await withRunSlot("a0", "203.0.113.8", fail(false)).catch(() => {});
    expect(await withRunSlot("a0", "203.0.113.8", async () => "ran")).to.equal("ran");
    await withRunSlot("a1", "203.0.113.9", fail(true)).catch(() => {});
    const err = await withRunSlot("a1", "203.0.113.10", async () => "ran").catch((e) => e);
    expect([err.status, err.message]).to.deep.equal([429, "Your previous run is still in progress"]);
  });
});
